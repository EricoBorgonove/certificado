import { hashPassword, hashToken, randomToken } from "./auth.js";
import { fail } from "./adminAuth.js";
import { buildAccessEmail } from "./email.js";
import { createRateLimiter } from "./rateLimit.js";
import { CertificateError, createAccessCode, normalizeAccessCode, normalizeEmail, normalizeName, normalizePassword } from "./rules.js";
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
 * Sign-up and password of the student. The password is always created by the
 * student, with a code sent by e-mail, which also confirms the address: in the
 * invitation, the sign-up or the recovery. Returns `invite`, for the admin. The login itself is in adminAuth.js.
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
    signupIpLimit = { limit: 30, windowMs: WINDOW_MS },
    requestEmailLimit = { limit: 4, windowMs: WINDOW_MS },
    // Resolves to the course, or null when its sign-up is closed.
    findOpenCourse,
    logError,
  } = options;
  const requestsByIp = createRateLimiter({ ...requestIpLimit, now });
  const signupsByIp = createRateLimiter({ ...signupIpLimit, now });
  const requestsByEmail = createRateLimiter({ ...requestEmailLimit, now });
  const resetsByIp = createRateLimiter({ ...requestIpLimit, now });

  async function sendCode(student, kind, { validity, validityMs }, courseId) {
    const code = createAccessCode();
    await repository.savePasswordToken({ tokenHash: hashToken(normalizeAccessCode(code)), studentId: student.id, courseId, expiresAtMs: now() + validityMs });
    // After "#" the code does not reach server logs.
    const url = `${publicUrl}/senha#${code}`;
    await mailer.sendMail(buildAccessEmail({ kind, name: student.name, email: student.email, code, url, validity, ...mail }));
  }
  const ONE_HOUR = { validity: "1 hora", validityMs: HOUR_MS };
  const ONE_WEEK = { validity: "7 dias", validityMs: 7 * 24 * HOUR_MS };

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
      sendCode(student, "password", ONE_HOUR).catch((error) => logError(request, error, "Falha ao enviar o código de senha do aluno"));
    }
    return { ok: true };
  });

  /**
   * Sign-up by the student: waits for the admin's approval. With courseId,
   * from the page of a course, using the code also pre-enrolls in it.
   */
  app.post(`${STUDENT_PATH}/cadastro/novo`, { preHandler: originGuard }, async (request) => {
    if (!mailer) throw new CertificateError("EMAIL_DESLIGADO", 503);
    const name = normalizeName(request.body?.name);
    const email = normalizeEmail(request.body?.email);
    if (!email) throw new CertificateError("CAMPO_OBRIGATORIO", 400, "email");
    const wantsCourse = request.body?.courseId !== undefined;
    const course = wantsCourse ? await findOpenCourse(request.body.courseId) : null;
    if (wantsCourse && !course) throw new CertificateError("INSCRICAO_FECHADA", 409);
    if (!signupsByIp.hit(request.ip) || !requestsByEmail.hit(email)) throw new CertificateError("MUITAS_TENTATIVAS", 429);
    // Whoever is already registered gets the code of the password instead.
    const known = await repository.findStudentByEmail(email);
    const send = async () => {
      if (known) return sendCode(known, "password", ONE_HOUR, course?.id);
      const id = await repository.insertStudent({ name, email, approval: "waiting" });
      return sendCode({ id, name, email }, "signup", ONE_HOUR, course?.id);
    };
    send().catch((error) => logError(request, error, "Falha no cadastro pelo aluno"));
    return { ok: true };
  });

  app.post(`${STUDENT_PATH}/senha`, { preHandler: originGuard }, async (request, reply) => {
    if (!resetsByIp.hit(request.ip)) throw new CertificateError("MUITAS_TENTATIVAS", 429);
    // Checked first: a password that is too short must not use up the code.
    const password = normalizePassword(request.body?.password);
    const token = await repository.takePasswordToken(hashToken(normalizeAccessCode(request.body?.code)), now());
    if (!token) throw new CertificateError("CODIGO_INVALIDO", 410, "code");
    const { studentId, courseId } = token;
    await repository.setStudentPassword(studentId, await hashPassword(password));
    // Ends other sessions and codes: whoever knew the old password is out.
    await repository.clearStudentAccess(studentId);
    // Only now the e-mail is confirmed. The sign-up may have closed meanwhile.
    if (courseId && (await findOpenCourse(courseId))) await repository.preEnroll(courseId, studentId);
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
        await sendCode(student, "invitation", ONE_WEEK);
      } catch (error) {
        logError(request, error, "Falha ao enviar o convite do aluno");
        throw new CertificateError("ERRO_ENVIO", 502);
      }
    },
  };
}
