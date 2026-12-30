import { hashPassword, hashToken, randomToken, verifyPassword } from "./auth.js";
import { fail } from "./adminAuth.js";
import { buildAccessEmail } from "./email.js";
import { createRateLimiter } from "./rateLimit.js";
import { CertificateError, createAccessCode, normalizeAccessCode, normalizeEmail, normalizeName, normalizeNews, normalizePassword, toAnswer } from "./rules.js";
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
    // Loose per address (IP): a whole class signs up from one network, with the QR code.
    requestIpLimit = { limit: 150, windowMs: WINDOW_MS },
    signupIpLimit = { limit: 100, windowMs: WINDOW_MS },
    requestEmailLimit = { limit: 4, windowMs: WINDOW_MS },
    // Throws when the request did not come from a person (turnstile.js).
    requireHuman,
    // Whether the password is in a known data breach (leakedPassword.js).
    isLeaked,
    // Resolves to the course, or null when its sign-up is closed.
    findOpenCourse,
    // Enters the student in the course.
    enter,
    // Records the authorization to use the data and the answer about the news.
    recordConsent,
    logError,
  } = options;
  const requestsByIp = createRateLimiter({ ...requestIpLimit, now });
  const signupsByIp = createRateLimiter({ ...signupIpLimit, now });
  const requestsByEmail = createRateLimiter({ ...requestEmailLimit, now });
  const resetsByIp = createRateLimiter({ ...requestIpLimit, now });

  const changesByStudent = createRateLimiter({ ...requestEmailLimit, now });

  async function sendCode(student, kind, { validity, validityMs }, { courseId, newEmail, news } = {}) {
    const code = createAccessCode();
    await repository.savePasswordToken({ tokenHash: hashToken(normalizeAccessCode(code)), studentId: student.id, courseId, newEmail, news, expiresAtMs: now() + validityMs });
    // After "#" the code does not reach server logs.
    const url = newEmail ? `${publicUrl}/aluno` : `${publicUrl}/senha#${code}`;
    await mailer.sendMail(buildAccessEmail({ kind, name: student.name, email: newEmail ?? student.email, code, url, validity, ...mail }));
  }
  /** Until the e-mail is confirmed, the name was typed by anyone: the message must not repeat it. */
  const codeKind = (student) => (student.approval === "waiting" && !student.password_hash ? "signup" : "password");
  const ONE_HOUR = { validity: "1 hora", validityMs: HOUR_MS };
  const ONE_DAY = { validity: "24 horas", validityMs: 24 * HOUR_MS };
  const ONE_WEEK = { validity: "7 dias", validityMs: 7 * 24 * HOUR_MS };

  const originGuard = async (request, reply) => {
    if (!isAllowedOrigin(request.headers, { allowedOrigins })) return fail(reply, 403, "ORIGEM_INVALIDA");
  };

  app.post(`${STUDENT_PATH}/senha/pedir`, { preHandler: originGuard }, async (request) => {
    if (!mailer) throw new CertificateError("EMAIL_DESLIGADO", 503);
    const email = normalizeEmail(request.body?.email);
    if (!email) throw new CertificateError("CAMPO_OBRIGATORIO", 400, "email");
    await requireHuman(request);
    if (!requestsByIp.hit(request.ip) || !requestsByEmail.hit(email)) throw new CertificateError("MUITAS_TENTATIVAS", 429);
    // Same answer for an unknown e-mail, and without waiting for the mail
    // server: neither the text nor the time tells who is a student.
    const student = await repository.findStudentByEmail(email);
    if (student) {
      sendCode(student, codeKind(student), ONE_HOUR).catch((error) => logError(request, error, "Falha ao enviar o código de senha do aluno"));
    }
    return { ok: true };
  });

  /**
   * Sign-up by the student: waits for the admin's approval. With courseId,
   * from the page of a course, using the code also enters it. A self-paced
   * course asks only for name and e-mail, so the consent is given here.
   */
  app.post(`${STUDENT_PATH}/cadastro/novo`, { preHandler: originGuard }, async (request) => {
    if (!mailer) throw new CertificateError("EMAIL_DESLIGADO", 503);
    const name = normalizeName(request.body?.name);
    const email = normalizeEmail(request.body?.email);
    if (!email) throw new CertificateError("CAMPO_OBRIGATORIO", 400, "email");
    const wantsCourse = request.body?.courseId !== undefined;
    const course = wantsCourse ? await findOpenCourse(request.body.courseId) : null;
    if (wantsCourse && !course) throw new CertificateError("INSCRICAO_FECHADA", 409);
    if (course?.self_paced && request.body?.accepted !== true) throw new CertificateError("ACEITE_OBRIGATORIO", 400, "accepted");
    const news = course?.self_paced ? normalizeNews(request.body?.news) : undefined;
    await requireHuman(request);
    if (!signupsByIp.hit(request.ip) || !requestsByEmail.hit(email)) throw new CertificateError("MUITAS_TENTATIVAS", 429);
    const chosen = { courseId: course?.id, news };
    // Whoever is already registered gets the code of the password instead.
    const known = await repository.findStudentByEmail(email);
    const send = async () => {
      if (known) return sendCode(known, codeKind(known), ONE_HOUR, chosen);
      const id = await repository.insertStudent({ name, email, approval: "waiting" });
      return sendCode({ id, name, email }, "signup", ONE_HOUR, chosen);
    };
    send().catch((error) => logError(request, error, "Falha no cadastro pelo aluno"));
    return { ok: true };
  });

  app.post(`${STUDENT_PATH}/senha`, { preHandler: originGuard }, async (request, reply) => {
    if (!resetsByIp.hit(request.ip)) throw new CertificateError("MUITAS_TENTATIVAS", 429);
    const tokenHash = hashToken(normalizeAccessCode(request.body?.code));
    // Checked first: a password that is refused must not use up the code.
    const ownerId = await repository.findPasswordTokenOwner(tokenHash, now());
    const password = normalizePassword(request.body?.password, ownerId ? await repository.findStudent(ownerId) : null);
    // Only with a code that works: nobody uses this route just to look passwords up.
    if (ownerId && (await isLeaked(password))) throw new CertificateError("SENHA_VAZADA", 400, "password");
    const token = await repository.takePasswordToken(tokenHash, now());
    if (!token) throw new CertificateError("CODIGO_INVALIDO", 410, "code");
    const { studentId, courseId, news } = token;
    await repository.setStudentPassword(studentId, await hashPassword(password));
    // Ends other sessions and codes: whoever knew the old password is out.
    await repository.clearStudentAccess(studentId);
    // Only now the e-mail is confirmed.
    if (toAnswer(news) !== null) await recordConsent(studentId, toAnswer(news));
    // The sign-up may have closed meanwhile.
    const course = courseId ? await findOpenCourse(courseId) : null;
    if (course) await enter(course, studentId);
    // The code came by e-mail: it does not stand in for the second step, which the login asks for.
    const signedIn = !(await repository.findTwoFactor(studentId))?.enabled_at_ms;
    if (signedIn) await students.open(reply, studentId);
    return { ok: true, signedIn };
  });

  /** First step of an e-mail change: a code to the new address. The old one stays valid until then. */
  app.post(`${STUDENT_PATH}/email`, { preHandler: originGuard }, async (request, reply) => {
    const current = await students.read(request);
    if (!current) return fail(reply, 401, "NAO_AUTENTICADO");
    if (!mailer) throw new CertificateError("EMAIL_DESLIGADO", 503);
    const newEmail = normalizeEmail(request.body?.email);
    if (!newEmail) throw new CertificateError("CAMPO_OBRIGATORIO", 400, "email");
    if (newEmail === current.email) throw new CertificateError("EMAIL_IGUAL", 400, "email");
    if (!changesByStudent.hit(current.id)) throw new CertificateError("MUITAS_TENTATIVAS", 429);
    const { password_hash: hash } = await repository.findStudentByEmail(current.email);
    if (!(await verifyPassword(request.body?.password, hash))) throw new CertificateError("SENHA_INCORRETA", 403, "password");
    if (!requestsByEmail.hit(newEmail)) throw new CertificateError("MUITAS_TENTATIVAS", 429);
    // Same answer when the address belongs to someone else: it must not tell who is a student.
    if (!(await repository.findStudentByEmail(newEmail))) {
      sendCode(current, "email", ONE_HOUR, { newEmail }).catch((error) => logError(request, error, "Falha ao enviar o código do novo e-mail"));
    }
    return { ok: true };
  });

  app.post(`${STUDENT_PATH}/email/confirmar`, { preHandler: originGuard }, async (request, reply) => {
    const current = await students.read(request);
    if (!current) return fail(reply, 401, "NAO_AUTENTICADO");
    if (!resetsByIp.hit(request.ip)) throw new CertificateError("MUITAS_TENTATIVAS", 429);
    const email = await repository.takeEmailToken(hashToken(normalizeAccessCode(request.body?.code)), current.id, now());
    if (!email) throw new CertificateError("CODIGO_INVALIDO", 410, "code");
    // Someone may have registered it meanwhile.
    if (await repository.findStudentByEmail(email)) throw new CertificateError("EMAIL_EM_USO", 409, "email");
    await repository.updateStudent(current.id, { name: current.name, email });
    // Codes sent to the old address and the other sessions stop working.
    await repository.clearStudentAccess(current.id);
    await students.open(reply, current.id);
    return { ok: true };
  });

  app.post(`${STUDENT_PATH}/sair`, { preHandler: originGuard }, async (request, reply) => {
    await students.close(request, reply);
    return { ok: true };
  });

  return {
    async invite(request, student, kind = "invitation") {
      if (!mailer) throw new CertificateError("EMAIL_DESLIGADO", 503);
      if (!student.email) throw new CertificateError("SEM_EMAIL", 409);
      try {
        await sendCode(student, kind, kind === "reset" ? ONE_DAY : ONE_WEEK);
      } catch (error) {
        logError(request, error, "Falha ao enviar o código ao aluno pelo painel");
        throw new CertificateError("ERRO_ENVIO", 502);
      }
    },
  };
}
