import QRCode from "qrcode";
import { fail } from "./adminAuth.js";
import { createLoginThrottle, verifyPassword } from "./auth.js";
import { CertificateError } from "./rules.js";
import { isAllowedOrigin } from "./security.js";
import { checkSecondFactor, createRecoveryCodes, createSecret, findStep } from "./twoFactor.js";

const ROUTE = "/api/aluno/duas-etapas";
const ISSUER = "Borgonove Tech";

/** Two-step verification, which each student turns on and off in their own area. The login asks for the code (adminAuth.js). */
export function registerStudentTwoFactor(app, { repository, students, allowedOrigins, now }) {
  const throttle = createLoginThrottle({ now });

  app.get(ROUTE, async (request, reply) => {
    const current = await students.read(request);
    if (!current) return fail(reply, 401, "NAO_AUTENTICADO");
    const factor = await repository.findTwoFactor(current.id);
    const enabled = Boolean(factor?.enabled_at_ms);
    return { ok: true, enabled, recoveryLeft: enabled ? factor.recovery_hashes.length : 0 };
  });

  /** POST { action: "start", password }, then { action: "confirm", code }. To turn it off, { action: "disable", password, code }. */
  app.post(ROUTE, async (request, reply) => {
    if (!isAllowedOrigin(request.headers, { allowedOrigins })) return fail(reply, 403, "ORIGEM_INVALIDA");
    const current = await students.read(request);
    if (!current) return fail(reply, 401, "NAO_AUTENTICADO");
    const { id, email } = current;
    const { action, password, code } = request.body ?? {};
    if (!["start", "confirm", "disable"].includes(action)) throw new CertificateError("ACAO_INVALIDA", 400);
    const factor = await repository.findTwoFactor(id);
    const enabled = Boolean(factor?.enabled_at_ms);
    if (enabled !== (action === "disable")) throw new CertificateError(enabled ? "2FA_JA_ATIVA" : "2FA_INATIVA", 409);

    // Counted before the check, so that simultaneous attempts do not pass the limit; taken back when right.
    if (throttle.isBlocked(id)) throw new CertificateError("MUITAS_TENTATIVAS", 429);
    throttle.fail(id);
    if (action !== "confirm") {
      const { password_hash: hash } = await repository.findStudentByEmail(email);
      if (!(await verifyPassword(password, hash))) throw new CertificateError("SENHA_INCORRETA", 403, "password");
    }

    if (action === "start") {
      const secret = createSecret();
      await repository.savePendingTwoFactor(id, secret);
      throttle.undo(id);
      const uri = `otpauth://totp/${encodeURIComponent(`${ISSUER}:${email}`)}?secret=${secret}&issuer=${encodeURIComponent(ISSUER)}`;
      // Drawn here: the secret never goes to an outside QR code service.
      return { ok: true, secret, qrCode: await QRCode.toDataURL(uri, { margin: 2, width: 240 }) };
    }

    if (action === "confirm") {
      const step = factor ? findStep(factor.secret, String(code ?? "").replace(/\s/g, ""), now()) : null;
      if (step === null) throw new CertificateError("CODIGO_2FA_INVALIDO", 403, "code");
      const { codes, hashes } = createRecoveryCodes();
      if (!(await repository.enableTwoFactor(id, { nowMs: now(), step, recoveryHashes: hashes }))) throw new CertificateError("2FA_JA_ATIVA", 409);
      throttle.undo(id);
      // Whoever was logged in elsewhere has to come in again, now with the code.
      await repository.clearStudentAccess(id);
      await students.open(reply, id);
      return { ok: true, enabled: true, recoveryCodes: codes };
    }

    if ((await checkSecondFactor(repository, id, code, now())) !== "ok") throw new CertificateError("CODIGO_2FA_INVALIDO", 403, "code");
    await repository.deleteTwoFactor(id);
    throttle.undo(id);
    return { ok: true, enabled: false };
  });
}
