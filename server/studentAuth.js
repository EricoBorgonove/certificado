import { randomInt } from "node:crypto";
import fastifyCookie from "@fastify/cookie";
import { fail } from "./adminAuth.js";
import { hashToken, randomToken, safeEqual } from "./auth.js";
import { buildLoginCodeEmail } from "./email.js";
import { createRateLimiter } from "./rateLimit.js";
import { CertificateError, normalizeEmail } from "./rules.js";
import { isAllowedOrigin } from "./security.js";

// Its own cookie and tables: a student session never opens the admin.
export const STUDENT_COOKIE = "borgonove_aluno";
const STUDENT_PATH = "/api/aluno";
const WINDOW_MS = 15 * 60 * 1000;
const CODE_MINUTES = 10;
const MAX_ATTEMPTS = 5;
const SESSION_MS = 7 * 24 * 60 * 60 * 1000;

const hashCode = (email, code) => hashToken(`${email}:${code}`);

/**
 * Login of the student: a six-digit code sent to the e-mail that is on the
 * class list, without a password. Returns `readEmail`, the e-mail of the
 * logged-in student or null.
 */
export async function registerStudentAuth(app, options) {
  const {
    repository,
    mailer,
    mail,
    production = false,
    allowedOrigins = [],
    now = Date.now,
    // Per address (IP) the limits are loose: a whole class shares one network.
    codeIpLimit = { limit: 60, windowMs: WINDOW_MS },
    codeEmailLimit = { limit: 4, windowMs: WINDOW_MS },
    loginIpLimit = { limit: 120, windowMs: WINDOW_MS },
    logError,
  } = options;

  await app.register(fastifyCookie);
  const codesByIp = createRateLimiter({ ...codeIpLimit, now });
  const codesByEmail = createRateLimiter({ ...codeEmailLimit, now });
  const loginsByIp = createRateLimiter({ ...loginIpLimit, now });
  const cookieOptions = { path: STUDENT_PATH, httpOnly: true, secure: production, sameSite: "lax" };

  app.addHook("onRequest", async (request, reply) => {
    reply.header("Cache-Control", "no-store");
    if (request.method === "POST" && !isAllowedOrigin(request.headers, { allowedOrigins })) {
      return fail(reply, 403, "ORIGEM_INVALIDA");
    }
  });

  function emailOf(request) {
    const email = normalizeEmail(request.body?.email);
    if (!email) throw new CertificateError("CAMPO_OBRIGATORIO", 400, "email");
    return email;
  }

  async function sendCode(email) {
    const code = String(randomInt(1_000_000)).padStart(6, "0");
    await repository.deleteExpiredStudentLogins(now());
    await repository.saveLoginCode({ email, codeHash: hashCode(email, code), expiresAtMs: now() + CODE_MINUTES * 60_000 });
    await mailer.sendMail(buildLoginCodeEmail({ email, code, minutes: CODE_MINUTES, ...mail }));
  }

  app.post(`${STUDENT_PATH}/codigo`, async (request) => {
    if (!mailer) throw new CertificateError("EMAIL_DESLIGADO", 503);
    const email = emailOf(request);
    if (!codesByIp.hit(request.ip) || !codesByEmail.hit(email)) throw new CertificateError("MUITAS_TENTATIVAS", 429);
    // Same answer for an unknown e-mail, and without waiting for the mail
    // server: neither the text nor the time tells who is a student.
    if (await repository.hasStudent(email)) {
      sendCode(email).catch((error) => logError(request, error, "Falha ao enviar o código de acesso do aluno"));
    }
    return { ok: true };
  });

  app.post(`${STUDENT_PATH}/entrar`, async (request, reply) => {
    const email = emailOf(request);
    if (!loginsByIp.hit(request.ip)) throw new CertificateError("MUITAS_TENTATIVAS", 429);
    const code = String(request.body?.code ?? "").replace(/\s+/g, "");
    // Counted before the comparison, so parallel guesses do not get extra tries.
    const codeHash = await repository.takeLoginAttempt({ email, nowMs: now(), maxAttempts: MAX_ATTEMPTS });
    const valid = codeHash && safeEqual(hashCode(email, code), codeHash);
    // Whoever deletes the code logs in: it works only once.
    if (!valid || !(await repository.deleteLoginCode(email))) throw new CertificateError("CODIGO_INVALIDO", 401, "code");

    const token = randomToken();
    await repository.createStudentSession({ idHash: hashToken(token), email, expiresAtMs: now() + SESSION_MS });
    reply.setCookie(STUDENT_COOKIE, token, { ...cookieOptions, maxAge: SESSION_MS / 1000 });
    return { ok: true };
  });

  app.post(`${STUDENT_PATH}/sair`, async (request, reply) => {
    const token = request.cookies[STUDENT_COOKIE];
    if (token) await repository.deleteStudentSession(hashToken(token));
    reply.clearCookie(STUDENT_COOKIE, cookieOptions);
    return { ok: true };
  });

  async function readEmail(request) {
    const token = request.cookies[STUDENT_COOKIE];
    return token ? repository.findStudentSession(hashToken(token), now()) : null;
  }

  return { readEmail };
}
