import { hashPassword, hashToken, randomToken } from "./auth.js";
import { fail } from "./adminAuth.js";
import { buildPasswordEmail } from "./email.js";
import { createRateLimiter } from "./rateLimit.js";
import { CertificateError, normalizeEmail, normalizePassword } from "./rules.js";
import { isAllowedOrigin } from "./security.js";

// Its own cookie and tables: a student session never opens the admin.
export const STUDENT_COOKIE = "borgonove_aluno";
const STUDENT_PATH = "/api/aluno";
const WINDOW_MS = 15 * 60 * 1000;
const HOUR_MS = 60 * 60 * 1000;
const SESSION_MS = 7 * 24 * HOUR_MS;

/** Student sessions: the cookie holds a random token; the table, its SHA-256. */
export function createStudentSessions({ repository, production = false, now = Date.now }) {
  const cookieOptions = { path: STUDENT_PATH, httpOnly: true, secure: production, sameSite: "lax" };
  return {
    async open(reply, studentId) {
      const token = randomToken();
      await repository.deleteExpiredStudentAccess(now());
      await repository.createStudentSession({ idHash: hashToken(token), studentId, expiresAtMs: now() + SESSION_MS });
      reply.setCookie(STUDENT_COOKIE, token, { ...cookieOptions, maxAge: SESSION_MS / 1000 });
    },

    /** The logged-in student, or null. */
    async read(request) {
      const token = request.cookies[STUDENT_COOKIE];
      return token ? repository.findStudentSession(hashToken(token), now()) : null;
    },

    async close(request, reply) {
      const token = request.cookies[STUDENT_COOKIE];
      if (token) await repository.deleteStudentSession(hashToken(token));
      this.forget(reply);
    },

    forget(reply) {
      reply.clearCookie(STUDENT_COOKIE, cookieOptions);
    },
  };
}

/**
 * Password of the student, always created by the student: through the link of
 * the invitation or of "first access or forgot my password". Returns
 * `invite`, used by the admin. The login itself is in adminAuth.js.
 */
export function registerStudentPassword(app, options) {
  const {
    repository,
    students,
    publicUrl,
    mailer,
    mail,
    allowedOrigins = [],
    now = Date.now,
    // Loose per address (IP): a whole class shares one network.
    requestIpLimit = { limit: 60, windowMs: WINDOW_MS },
    requestEmailLimit = { limit: 4, windowMs: WINDOW_MS },
    logError,
  } = options;
  const requestsByIp = createRateLimiter({ ...requestIpLimit, now });
  const requestsByEmail = createRateLimiter({ ...requestEmailLimit, now });
  const resetsByIp = createRateLimiter({ ...requestIpLimit, now });

  async function sendLink(student, { validity, validityMs, invitation }) {
    const token = randomToken();
    await repository.savePasswordToken({ tokenHash: hashToken(token), studentId: student.id, expiresAtMs: now() + validityMs });
    // After "#" the token does not reach server logs.
    const url = `${publicUrl}/senha#${token}`;
    await mailer.sendMail(buildPasswordEmail({ name: student.name, email: student.email, url, validity, invitation, ...mail }));
  }

  const originGuard = async (request, reply) => {
    if (!isAllowedOrigin(request.headers, { allowedOrigins })) return fail(reply, 403, "ORIGEM_INVALIDA");
  };

  app.post(`${STUDENT_PATH}/senha/pedir`, { preHandler: originGuard }, async (request) => {
    if (!mailer) throw new CertificateError("EMAIL_DESLIGADO", 503);
    const email = normalizeEmail(request.body?.email);
    if (!email) throw new CertificateError("CAMPO_OBRIGATORIO", 400, "email");
    if (!requestsByIp.hit(request.ip) || !requestsByEmail.hit(email)) throw new CertificateError("MUITAS_TENTATIVAS", 429);
    // Same answer for an unknown e-mail, and without waiting for the mail
    // server: neither the text nor the time tells who is a student.
    const student = await repository.findStudentByEmail(email);
    if (student) {
      sendLink(student, { validity: "1 hora", validityMs: HOUR_MS }).catch((error) =>
        logError(request, error, "Falha ao enviar o link de senha do aluno"),
      );
    }
    return { ok: true };
  });

  app.post(`${STUDENT_PATH}/senha`, { preHandler: originGuard }, async (request, reply) => {
    if (!resetsByIp.hit(request.ip)) throw new CertificateError("MUITAS_TENTATIVAS", 429);
    // Checked first: a password that is too short must not use up the link.
    const password = normalizePassword(request.body?.password);
    const studentId = await repository.takePasswordToken(hashToken(String(request.body?.token ?? "")), now());
    if (!studentId) throw new CertificateError("LINK_INVALIDO", 410);
    await repository.setStudentPassword(studentId, await hashPassword(password));
    // Ends other sessions and links: whoever knew the old password is out.
    await repository.clearStudentAccess(studentId);
    await students.open(reply, studentId);
    return { ok: true };
  });

  app.post(`${STUDENT_PATH}/sair`, { preHandler: originGuard }, async (request, reply) => {
    await students.close(request, reply);
    return { ok: true };
  });

  return {
    async invite(request, student) {
      if (!mailer) throw new CertificateError("EMAIL_DESLIGADO", 503);
      if (!student.email) throw new CertificateError("SEM_EMAIL", 409);
      try {
        await sendLink(student, { validity: "7 dias", validityMs: 7 * 24 * HOUR_MS, invitation: true });
      } catch (error) {
        logError(request, error, "Falha ao enviar o convite do aluno");
        throw new CertificateError("ERRO_ENVIO", 502);
      }
    },
  };
}
