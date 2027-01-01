import fs from "node:fs";
import path from "node:path";
import Fastify, { LogController } from "fastify";
import fastifyCompress from "@fastify/compress";
import fastifyStatic from "@fastify/static";
import { unavailableRepository } from "./db.js";
import { nowAt } from "./time.js";
import { createRateLimiter } from "./rateLimit.js";
import { normalizeReceipt, sendReceipt } from "./receipts.js";
import { fail, registerAdminAuth } from "./adminAuth.js";
import { isAllowedOrigin, securityHeaders } from "./security.js";
import { renderCertificate } from "./pdf.js";
import { createStudentSessions, registerStudentPassword } from "./studentAuth.js";
import { COURSE_TEXT_MAX, MATERIAL_MAX_BYTES } from "../shared/materials.js";
import { RECEIPT_MAX_BYTES } from "../shared/receipt.js";
import { IMAGE_MAX_BYTES } from "../shared/images.js";
import { isCourseName } from "../shared/course.js";
import { formatHours, hasTimes, scheduleChange } from "../shared/schedule.js";
import { isProfileComplete, PROFILE_FIELDS } from "../shared/profile.js";
import { registerStudentTwoFactor } from "./studentTwoFactor.js";
import { createLeakChecker } from "./leakedPassword.js";
import { createTurnstileVerifier } from "./turnstile.js";
import { checkSecondFactor } from "./twoFactor.js";
import { buildApprovalEmail, buildCertificateEmail, buildEnrollmentEmail, buildPreEnrollmentEmail, buildReceiptNotice, buildScheduleEmail, buildSignupNotice, escapeHtml } from "./email.js";
import { isImageId, normalizeImage } from "./images.js";
import { moveId, normalizeDescription, normalizeFile, normalizeLink, normalizeText, normalizeTitle, sendMaterial } from "./materials.js";
import { normalizeProfile } from "./profile.js";
import { CertificateError, createCode, isValidDate, longPeriod, normalizeCode, normalizeCourse, normalizeEmail, normalizeName, normalizeNews, normalizeSignup, normalizeStatus, parseId, parsePreviousDays, parseSignature, parseStudentLine, shiftDays, toAnswer } from "./rules.js";

const MAX_NAMES = 300;
// Who is in the roll call and can open the content.
const IN_CLASS = new Set(["enrolled", "finished"]);

function profileOf(student) {
  const profile = { name: student.name, email: student.email, accepted_at: student.accepted_at };
  for (const { key } of PROFILE_FIELDS) profile[key] = student[key];
  return profile;
}

/** [{ date, present: [enrollment ids] }], one per class day. */
function classesFrom(attendance) {
  const days = new Map();
  for (const { class_date: date, participant_id: id, present } of attendance) {
    if (!days.has(date)) days.set(date, []);
    if (present) days.get(date).push(id);
  }
  return [...days].map(([date, present]) => ({ date, present }));
}

/** "das 8h às 17h" when every day has the same times; otherwise "". */
function commonHours(days) {
  const hours = new Set(days.map((day) => formatHours(day)));
  return hours.size === 1 ? [...hours][0] : "";
}

/** index.html with the course in the title and in the description. */
function signupHtml(html, course, days) {
  const title = escapeHtml(`${course.name} | Borgonove Tech`);
  const description = escapeHtml(course.self_paced ? `Inscrições abertas. ${course.content}`.trim() : datedDescription(course, days));
  return html
    .replace(/<title>[^<]*/, () => `<title>${title}`)
    .replace(/(<meta property="og:title" content=")[^"]*/, (match, start) => start + title)
    .replace(/(<meta (?:name|property)="(?:og:)?description" content=")[^"]*/g, (match, start) => start + description);
}

function datedDescription(course, days) {
  const when = [longPeriod(course.event_date, course.end_date), commonHours(days), course.schedule].filter(Boolean).join(", ");
  return `Inscrições abertas, vagas limitadas. ${when}. ${course.address}. ${course.price}.`;
}

/**
 * HTTP server: public validation, PDF, the student area and the admin. The database and the
 * clock are injected, so the tests run without network.
 */
export async function buildCertificatesApp({
  distDir,
  // Where the QR code and LinkedIn point to.
  publicUrl = "https://certificados.borgonove.com",
  linkedinOrganizationId = "",
  // Login (db.js) and certificates (repository.js).
  authRepository = unavailableRepository(),
  repository = unavailableRepository(),
  // Nodemailer transport, or null while SMTP is not configured.
  mailer = null,
  mail = {},
  // Cloudflare Turnstile, in the login and in the sign-up. Off without the secret.
  turnstileSecret = "",
  fetchImpl = globalThis.fetch,
  production = false,
  allowedOrigins = [],
  trustProxy = "loopback,linklocal,uniquelocal",
  timezone = "-03:00",
  now = Date.now,
  lookupLimit = { limit: 120, windowMs: 5 * 60 * 1000 },
  logger = true,
  admin = {},
  student = {},
}) {
  const app = Fastify({
    logger,
    logController: new LogController({ disableRequestLogging: true }),
    trustProxy,
    bodyLimit: 64 * 1024,
  });
  const headers = securityHeaders({ production });
  app.addHook("onSend", async (request, reply, payload) => {
    // An answer may bring its own, as the PDFs shown in a frame.
    for (const [name, value] of Object.entries(headers)) if (!reply.hasHeader(name)) reply.header(name, value);
    return payload;
  });
  await app.register(fastifyCompress, { global: true });

  const dbNow = () => nowAt(timezone, new Date(now()));
  const validationUrl = (code) => `${publicUrl}/c/${code}`;
  const logError = (request, error, message) =>
    request.log.error({ err: { name: error?.name, code: error?.code, message: String(error?.message).slice(0, 300) } }, message);

  const verifyHuman = createTurnstileVerifier({ secret: turnstileSecret, fetchImpl, logError: (error, message) => logError(app, error, message) });
  const isLeaked = createLeakChecker({ fetchImpl, logError: (error, message) => logError(app, error, message) });
  /** Refuses the request when Cloudflare does not confirm it came from a person. */
  async function requireHuman(request) {
    if (!(await verifyHuman(request.body?.turnstileToken, request.ip))) throw new CertificateError("CAPTCHA_INVALIDO", 403);
  }

  app.setErrorHandler((error, request, reply) => {
    if (error instanceof CertificateError) return fail(reply, error.status, error.code, error.field);
    const status = error.statusCode && error.statusCode < 500 ? error.statusCode : 500;
    if (status === 500) logError(request, error, "Erro no servidor de certificados");
    return fail(reply, status, status === 500 ? "ERRO_INTERNO" : "REQUISICAO_INVALIDA");
  });

  app.get("/healthz", async () => ({ ok: true }));

  function sendPdf(reply, pdf, filename, disposition = "attachment") {
    return reply
      .type("application/pdf")
      .header("Content-Disposition", `${disposition}; filename="${filename}"`)
      .header("X-Robots-Tag", "noindex")
      .send(pdf);
  }

  // --- Public: whoever has the code sees what is printed on the certificate.
  const lookups = createRateLimiter({ ...lookupLimit, now });

  async function findIssued(request, reply) {
    reply.header("Cache-Control", "no-store");
    if (!lookups.hit(request.ip)) throw new CertificateError("MUITAS_TENTATIVAS", 429);
    const code = normalizeCode(request.params.code);
    const participant = code ? await repository.findParticipantByCode(code) : null;
    if (!participant) throw new CertificateError("NAO_ENCONTRADO", 404);
    return participant;
  }

  app.get("/api/certificados/:code", async (request, reply) => {
    const participant = await findIssued(request, reply);
    // A revoked certificate no longer shows whose it was.
    if (participant.revoked_at) return { ok: true, status: "revoked", code: participant.code };
    const course = await repository.findCourse(participant.course_id);
    return {
      ok: true,
      status: "valid",
      code: participant.code,
      name: participant.name,
      course: course.name,
      date: course.event_date,
      endDate: course.end_date,
      place: course.place,
      hours: course.hours,
      content: course.content,
      instructor: course.instructor_name,
      issuedAt: participant.issued_at.slice(0, 10),
      url: validationUrl(participant.code),
      linkedinOrganizationId,
    };
  });

  app.get("/api/certificados/:code/pdf", async (request, reply) => {
    const participant = await findIssued(request, reply);
    if (participant.revoked_at) throw new CertificateError("REVOGADO", 410);
    const pdf = await renderCertificate({
      course: await repository.findCourse(participant.course_id),
      name: participant.name,
      code: participant.code,
      validationUrl: validationUrl(participant.code),
    });
    return sendPdf(reply, pdf, `certificado-${participant.code}.pdf`);
  });

  // --- Sign-up page of a course
  /** The course, or null when its sign-up is closed or its date has passed. */
  async function findOpenCourse(value) {
    const id = parseId(value);
    const course = id ? await repository.findSignupCourse(id) : null;
    return course?.signup_open && (course.self_paced || course.event_date >= dbNow().slice(0, 10)) ? course : null;
  }

  /** Enters who signed up alone. A self-paced course has no payment: the access, and so the approval, is immediate. */
  async function enter(course, studentId) {
    const entered = await repository.selfEnroll(course.id, studentId);
    if (course.self_paced) await repository.approveStudent(studentId);
    // Not awaited: the sign-up is done, whatever happens to the notices.
    if (!entered) return;
    notifySignup(course, studentId).catch((error) => logError(app, error, "Falha ao avisar a nova inscrição"));
    if (!course.self_paced) notifyPreEnrollment(course, studentId).catch((error) => logError(app, error, "Falha ao avisar o aluno da pré-matrícula"));
  }

  /** The consent of who signed up alone. What the student had already answered stays. */
  async function recordConsent(studentId, news) {
    const current = await repository.findStudent(studentId);
    if (!current.accepted_at) await repository.setAccepted(studentId, dbNow());
    if (toAnswer(current.news) === null) await repository.setNews(studentId, news, dbNow());
  }

  async function notifySignup(course, studentId) {
    if (!mailer || !mail.notifyTo) return;
    const student = await repository.findStudent(studentId);
    await mailer.sendMail(buildSignupNotice({ course, student, url: `${publicUrl}/admin/cursos/${course.id}`, ...mail }));
  }

  async function notifyReceipt(item, student) {
    if (!mailer || !mail.notifyTo) return;
    await mailer.sendMail(buildReceiptNotice({ course: item.course, price: item.price, student, url: `${publicUrl}/admin/cursos/${item.course_id}`, ...mail }));
  }

  async function notifyPreEnrollment(course, studentId) {
    if (!mailer) return;
    const [{ name, email }, days] = await Promise.all([repository.findStudent(studentId), repository.listCourseDays(course.id)]);
    await mailer.sendMail(buildPreEnrollmentEmail({ course, days, name, email, url: `${publicUrl}/entrar`, ...mail }));
  }

  app.get("/api/inscricao/:id", async (request, reply) => {
    reply.header("Cache-Control", "no-store");
    const course = await findOpenCourse(request.params.id);
    if (!course) throw new CertificateError("INSCRICAO_FECHADA", 404);
    return {
      ok: true,
      course: {
        id: course.id,
        name: course.name,
        selfPaced: Boolean(course.self_paced),
        date: course.event_date,
        endDate: course.end_date,
        days: await repository.listCourseDays(course.id),
        hours: course.hours,
        schedule: course.schedule,
        address: course.address,
        price: course.price,
        note: course.signup_note,
        content: course.content,
        instructor: course.instructor_name,
      },
    };
  });

  /** For the home page of the site: the next courses with the sign-up texts filled in, unless hidden. */
  app.get("/api/cursos", async (request, reply) => {
    // Read by another address (www.borgonove.com). Only public data, no session.
    reply.header("Access-Control-Allow-Origin", "*").header("Cache-Control", "no-cache");
    const today = dbNow().slice(0, 10);
    const upcoming = (await repository.listCourses()).filter((course) => !course.hidden && !course.self_paced && course.event_date >= today && course.address && course.price);
    const courses = (await Promise.all(upcoming.map(async (course) => ({ ...course, days: await repository.listCourseDays(course.id) }))))
      .filter((course) => course.schedule || hasTimes(course.days))
      .sort((a, b) => a.event_date.localeCompare(b.event_date) || a.id - b.id);
    return {
      ok: true,
      courses: courses.map((course) => ({
        id: course.id,
        name: course.name,
        date: course.event_date,
        endDate: course.end_date,
        days: course.days,
        schedule: course.schedule,
        address: course.address,
        price: course.price,
        note: course.signup_note,
        open: Boolean(course.signup_open),
      })),
    };
  });

  // --- Login, student area and admin
  await app.register(async (scope) => {
    const students = createStudentSessions({ repository, production, now });
    const { guard } = await registerAdminAuth(scope, {
      repository: authRepository,
      findStudentByEmail: (email) => repository.findStudentByEmail(email),
      students,
      checkStudentCode: (id, code) => checkSecondFactor(repository, id, code, now()),
      requireHuman,
      production,
      allowedOrigins,
      now,
      logError,
      ...admin,
    });
    const { invite } = registerStudentPassword(scope, {
      repository,
      students,
      publicUrl,
      mailer,
      mail,
      allowedOrigins,
      now,
      requireHuman,
      isLeaked,
      findOpenCourse,
      enter,
      recordConsent,
      logError,
      ...student,
    });

    registerStudentTwoFactor(scope, { repository, students, allowedOrigins, now });

    /** The courses and certificates of who is logged in. */
    scope.get("/api/aluno", async (request) => {
      const current = await students.read(request);
      if (!current) return { ok: true, authenticated: false };
      /** The class days and, only for who is, or was, in the class, the own attendance and whether there is content. */
      async function classroomOf(item) {
        const days = await repository.listCourseDays(item.course_id);
        if (!IN_CLASS.has(item.status)) return { days, hasContent: false };
        const classes = classesFrom(await repository.listAttendance(item.course_id));
        return {
          hasContent: item.items > 0,
          progress: { done: item.items_done, total: item.items },
          // present is null while the day has no roll call.
          days: days.map((day) => ({ ...day, present: classes.find(({ date }) => date === day.date)?.present.includes(item.id) ?? null })),
        };
      }
      const describe = async (item) => ({
        id: item.id,
        courseId: item.course_id,
        status: item.status,
        course: item.course,
        selfPaced: Boolean(item.self_paced),
        date: item.event_date,
        endDate: item.end_date,
        place: item.place,
        hours: item.hours,
        ...(item.status === "pending" && { price: item.price, receiptAt: item.receipt_at?.slice(0, 10) ?? null }),
        revoked: Boolean(item.revoked_at),
        ...(item.code &&
          !item.revoked_at && {
            code: item.code,
            issuedAt: item.issued_at.slice(0, 10),
            url: validationUrl(item.code),
            linkedinOrganizationId,
          }),
        ...(await classroomOf(item)),
      });
      const courses = await Promise.all((await repository.listStudentCourses(current.id)).map(describe));
      return {
        ok: true,
        authenticated: true,
        approved: current.approval === "approved",
        complete: isProfileComplete(current),
        // null while the student has not answered.
        news: toAnswer(current.news),
        nameLocked: courses.some((item) => item.code),
        student: profileOf(current),
        courses,
      };
    });

    /** The course, for a student who is, or was, in it. For anyone else its content does not exist. */
    async function classOf(request, courseId) {
      const current = await students.read(request);
      if (!current) throw new CertificateError("NAO_AUTENTICADO", 401);
      const course = (await repository.listStudentCourses(current.id)).find((item) => item.course_id === courseId && IN_CLASS.has(item.status));
      return course ? { ...course, student_id: current.id } : null;
    }

    /** An item the student can open: its course, its section and itself are open to them. */
    async function openMaterialOf(request) {
      const id = parseId(request.params.id);
      const material = id ? await repository.findMaterial(id) : null;
      // Asked even without a material: who is not logged in learns nothing about the ids.
      const course = await classOf(request, material?.course_id);
      if (!course || material.hidden || material.section_hidden) throw new CertificateError("MATERIAL_NAO_ENCONTRADO", 404);
      return { ...material, student_id: course.student_id };
    }

    /** What the admin left visible, by section. The texts are read one at a time. */
    scope.get("/api/aluno/cursos/:id/conteudo", async (request) => {
      const course = await classOf(request, parseId(request.params.id));
      if (!course) throw new CertificateError("CURSO_NAO_ENCONTRADO", 404);
      const materials = (await repository.listMaterials(course.course_id)).filter((item) => !item.hidden);
      const done = new Set(await repository.listDone(course.student_id, course.course_id));
      const sections = (await repository.listSections(course.course_id))
        .filter((section) => !section.hidden)
        .map(({ id, title }) => ({
          id,
          title,
          items: materials
            .filter((item) => item.section_id === id)
            .map((item) => ({ id: item.id, title: item.title, isText: Boolean(item.is_text), url: item.url, fileName: item.file_name, fileSize: item.file_size, description: item.description, done: done.has(item.id) })),
        }))
        .filter((section) => section.items.length > 0);
      return { ok: true, course: course.course, sections };
    });

    scope.get("/api/aluno/textos/:id", async (request) => {
      const material = await openMaterialOf(request);
      if (!material.is_text) throw new CertificateError("MATERIAL_NAO_ENCONTRADO", 404);
      return { ok: true, title: material.title, text: await repository.findText(material.id) };
    });

    /**
     * An image of a text. Without login: the student and the admin have different cookies, each for its own
     * addresses, and the same text is shown to both. The id cannot be guessed, and the content never changes.
     */
    scope.get("/api/imagens/:id", async (request, reply) => {
      const image = isImageId(request.params.id) ? await repository.findImage(request.params.id) : null;
      if (!image) throw new CertificateError("NAO_ENCONTRADO", 404);
      return reply.type(image.type).header("Cache-Control", "public, max-age=31536000, immutable").header("X-Robots-Tag", "noindex").send(image.content);
    });

    /** The student marks the item as done, or takes the mark off. */
    scope.put("/api/aluno/materiais/:id/concluido", async (request, reply) => {
      if (!isAllowedOrigin(request.headers, { allowedOrigins })) return fail(reply, 403, "ORIGEM_INVALIDA");
      const material = await openMaterialOf(request);
      await repository.setDone(material.student_id, material.id, request.body?.done === true ? dbNow() : null);
      return { ok: true };
    });

    scope.get("/api/aluno/materiais/:id", async (request, reply) => {
      const material = await openMaterialOf(request);
      if (!material.file_name) throw new CertificateError("MATERIAL_NAO_ENCONTRADO", 404);
      return sendMaterial(reply, material, repository.readFile(material.id));
    });

    /** The student's own data. Once saved, the CPF is changed only by the admin. */
    scope.put("/api/aluno/cadastro", async (request, reply) => {
      if (!isAllowedOrigin(request.headers, { allowedOrigins })) return fail(reply, 403, "ORIGEM_INVALIDA");
      const current = await students.read(request);
      if (!current) return fail(reply, 401, "NAO_AUTENTICADO");
      const profile = normalizeProfile(request.body, { today: dbNow().slice(0, 10), complete: true });
      const name = normalizeName(request.body?.name);
      if (current.cpf && profile.cpf !== current.cpf) throw new CertificateError("CPF_BLOQUEADO", 409, "cpf");
      if (!current.accepted_at && request.body?.accepted !== true) throw new CertificateError("ACEITE_OBRIGATORIO", 400, "accepted");
      // Asked once, with the consent; later the student may change the answer here.
      const firstAnswer = !current.accepted_at && current.news === null;
      const news = firstAnswer || request.body?.news !== undefined ? normalizeNews(request.body?.news) : null;
      if (name !== current.name) {
        // The name is printed on the certificates already issued.
        const issued = (await repository.listStudentCourses(current.id)).some((item) => item.code);
        if (issued) throw new CertificateError("NOME_BLOQUEADO", 409, "name");
        await repository.updateStudent(current.id, { name, email: current.email });
      }
      await repository.updateProfile(current.id, profile);
      if (!current.accepted_at) await repository.setAccepted(current.id, dbNow());
      // Repeating the answer keeps the first date: it is the record of the consent.
      if (news !== null && news !== toAnswer(current.news)) await repository.setNews(current.id, news, dbNow());
      return { ok: true };
    });

    /** Changes the answer alone: who has not completed the record can also cancel. */
    scope.put("/api/aluno/novidades", async (request, reply) => {
      if (!isAllowedOrigin(request.headers, { allowedOrigins })) return fail(reply, 403, "ORIGEM_INVALIDA");
      const current = await students.read(request);
      if (!current) return fail(reply, 401, "NAO_AUTENTICADO");
      const news = normalizeNews(request.body?.news);
      if (!current.accepted_at) throw new CertificateError("ACEITE_OBRIGATORIO", 409, "accepted");
      if (news !== toAnswer(current.news)) await repository.setNews(current.id, news, dbNow());
      return { ok: true };
    });

    /** Enters who is already logged in. */
    scope.post("/api/aluno/inscricao", async (request, reply) => {
      if (!isAllowedOrigin(request.headers, { allowedOrigins })) return fail(reply, 403, "ORIGEM_INVALIDA");
      const current = await students.read(request);
      if (!current) return fail(reply, 401, "NAO_AUTENTICADO");
      const course = await findOpenCourse(request.body?.courseId);
      if (!course) throw new CertificateError("INSCRICAO_FECHADA", 409);
      await enter(course, current.id);
      return { ok: true };
    });

    const receiptsByStudent = createRateLimiter({ limit: 10, windowMs: 60 * 60 * 1000, now });
    await scope.register(async (upload) => {
      /** The payment receipt of who is pre-enrolled. The body is the file itself. */
      upload.addContentTypeParser("application/octet-stream", { parseAs: "buffer" }, async (request, body) => body);
      upload.decorateRequest("enrollment", null);
      // Checked before the body: only who has to pay makes the server receive a file.
      const beforeUpload = async (request, reply) => {
        if (!isAllowedOrigin(request.headers, { allowedOrigins })) return fail(reply, 403, "ORIGEM_INVALIDA");
        const current = await students.read(request);
        if (!current) return fail(reply, 401, "NAO_AUTENTICADO");
        const id = parseId(request.params.id);
        const item = (await repository.listStudentCourses(current.id)).find((course) => course.id === id);
        if (!item) return fail(reply, 404, "MATRICULA_NAO_ENCONTRADA");
        if (item.status !== "pending") return fail(reply, 409, "MATRICULA_JA_CONFIRMADA");
        if (!receiptsByStudent.hit(String(current.id))) return fail(reply, 429, "MUITAS_TENTATIVAS");
        request.enrollment = { item, student: current };
      };
      upload.put("/api/aluno/matriculas/:id/comprovante", { bodyLimit: RECEIPT_MAX_BYTES, onRequest: beforeUpload }, async (request) => {
        const { item, student: sender } = request.enrollment;
        await repository.saveReceipt(item.id, normalizeReceipt(request.query.nome, request.body), dbNow());
        // Not awaited: the receipt is saved, and shows in the panel, whatever happens to the notice.
        notifyReceipt(item, sender).catch((error) => logError(app, error, "Falha ao avisar o comprovante"));
        return { ok: true };
      });
    });

    const protectedRoutes = async (routes) => {
      routes.addHook("preHandler", async (request, reply) => {
        if (!(await guard(request, reply))) return reply;
      });

      async function courseOf(request) {
        const id = parseId(request.params.id);
        const course = id ? await repository.findCourse(id) : null;
        if (!course) throw new CertificateError("CURSO_NAO_ENCONTRADO", 404);
        return course;
      }
      /** For the days, the roll call and the certificate, which a self-paced course does not have. */
      async function datedCourseOf(request) {
        const course = await courseOf(request);
        if (course.self_paced) throw new CertificateError("CURSO_LIVRE", 409);
        return course;
      }
      async function participantOf(request) {
        const id = parseId(request.params.id);
        const participant = id ? await repository.findParticipant(id) : null;
        if (!participant) throw new CertificateError("MATRICULA_NAO_ENCONTRADA", 404);
        return participant;
      }
      async function studentOf(id) {
        const student = parseId(id) ? await repository.findStudent(parseId(id)) : null;
        if (!student) throw new CertificateError("ALUNO_NAO_ENCONTRADO", 404);
        return student;
      }
      /** Refuses an e-mail that belongs to another student. */
      async function checkEmailFree(email, studentId) {
        const owner = email ? await repository.findStudentByEmail(email) : null;
        if (owner && owner.id !== studentId) throw new CertificateError("EMAIL_EM_USO", 409, "email");
      }
      /** Resolves to true when the student has to confirm a new address. */
      async function saveStudent(student, { name, email }) {
        await checkEmailFree(email, student.id);
        await repository.updateStudent(student.id, { name, email });
        if (student.email && student.email !== email) {
          // The password and the two-step verification were set by whoever reads the old address.
          await repository.setStudentPassword(student.id, null);
          await repository.deleteTwoFactor(student.id);
          await repository.clearStudentAccess(student.id);
          return Boolean(email);
        }
        return false;
      }
      /** The list leaves the personal data out: it is only on the student's own page. */
      const studentList = async () => ({
        ok: true,
        emailEnabled: Boolean(mailer),
        students: (await repository.listStudents()).map((item) => ({
          id: item.id,
          name: item.name,
          email: item.email,
          has_password: item.has_password,
          approval: item.approval,
          complete: isProfileComplete(item),
          news: Boolean(item.news && item.has_password),
          courses: item.courses,
        })),
      });
      async function enroll(courseId, studentId, status) {
        await repository.insertParticipant(courseId, studentId, status);
        // Enrolling someone who signed up alone is also approving them.
        await repository.approveStudent(studentId);
      }
      /** Tells the student about the enrollment: "sent", "failed", or null when there is nothing to send. */
      async function notifyEnrollment(request, { course_id: courseId, name, email }) {
        const course = await repository.findCourse(courseId);
        if (!mailer || !email || isOver(course)) return null;
        try {
          const days = await repository.listCourseDays(courseId);
          await mailer.sendMail(buildEnrollmentEmail({ course, days, name, email, url: `${publicUrl}/entrar`, ...mail }));
          return "sent";
        } catch (error) {
          logError(request, error, "Falha ao avisar da matrícula");
          return "failed";
        }
      }
      const isOver = (course) => !course.self_paced && course.end_date < dbNow().slice(0, 10);
      async function details(id) {
        const { signature, ...course } = await repository.findCourse(id);
        const materials = await repository.listMaterials(id);
        const done = new Map((await repository.listProgress(id)).map((item) => [item.student_id, item.done]));
        return {
          ok: true,
          course: { ...course, has_signature: Boolean(signature) },
          // The sign-up closes and the course leaves the home page of the site.
          started: !course.self_paced && course.event_date < dbNow().slice(0, 10),
          over: isOver(course),
          participants: (await repository.listParticipants(id)).map((person) => ({ ...person, items_done: done.get(person.student_id) ?? 0 })),
          days: await repository.listCourseDays(id),
          classes: classesFrom(await repository.listAttendance(id)),
          content: { sections: (await repository.listSections(id)).length, items: materials.length, visible: materials.filter((item) => !item.hidden && !item.section_hidden).length },
          publicUrl,
          emailEnabled: Boolean(mailer),
        };
      }

      async function sendCertificate(request, { course, name, email, code, url }) {
        if (!mailer) throw new CertificateError("EMAIL_DESLIGADO", 503);
        const pdf = await renderCertificate({ course, name, code, validationUrl: url });
        try {
          await mailer.sendMail(buildCertificateEmail({ course, name, email, code, url, pdf, ...mail }));
        } catch (error) {
          logError(request, error, "Falha ao enviar certificado por e-mail");
          throw new CertificateError("ERRO_ENVIO", 502);
        }
      }

      routes.get("/cursos", async () => ({ ok: true, courses: await repository.listCourses() }));

      routes.post("/cursos", async (request, reply) => {
        const id = await repository.insertCourse(normalizeCourse(request.body, { selfPaced: request.body?.self_paced === true }));
        return reply.code(201).send(await details(id));
      });

      /** Another course with the same data and content, without the students. A dated one gets a new first day. */
      routes.post("/cursos/:id/clonar", async (request, reply) => {
        const course = await courseOf(request);
        const name = normalizeTitle(request.body?.name);
        const days = course.self_paced ? [] : shiftDays(await repository.listCourseDays(course.id), request.body?.date);
        return reply.code(201).send(await details(await repository.cloneCourse(course.id, { name, days })));
      });

      routes.get("/cursos/:id", async (request) => details((await courseOf(request)).id));

      routes.put("/cursos/:id", async (request) => {
        const course = await courseOf(request);
        // The kind is chosen once, when the course is created.
        const input = normalizeCourse(request.body, { selfPaced: Boolean(course.self_paced) });
        // A roll call never loses its day: it has to be deleted first.
        const dates = new Set(input.days.map((day) => day.date));
        if (classesFrom(await repository.listAttendance(course.id)).some(({ date }) => !dates.has(date))) throw new CertificateError("DIA_COM_CHAMADA", 409, "days");
        await repository.updateCourse(course.id, input);
        return details(course.id);
      });

      /** With students, the name of the course has to be typed: they may have entered after the page was opened. */
      routes.delete("/cursos/:id", async (request) => {
        const course = await courseOf(request);
        const enrolled = await repository.listParticipants(course.id);
        if (enrolled.some((person) => person.code)) throw new CertificateError("CURSO_COM_CERTIFICADO", 409);
        if (enrolled.length > 0 && !isCourseName(request.body?.name, course.name)) throw new CertificateError("CURSO_COM_ALUNOS", 409, "name");
        if (!(await repository.deleteCourse(course.id))) throw new CertificateError("CURSO_COM_CERTIFICADO", 409);
        return { ok: true };
      });

      routes.put("/cursos/:id/inscricao", async (request) => {
        const course = await courseOf(request);
        const days = await repository.listCourseDays(course.id);
        await repository.updateSignup(course.id, normalizeSignup(request.body, { hasTimes: hasTimes(days), selfPaced: Boolean(course.self_paced) }));
        return details(course.id);
      });

      routes.put("/cursos/:id/visibilidade", async (request) => {
        const course = await courseOf(request);
        await repository.setHidden(course.id, request.body?.hidden === true);
        return details(course.id);
      });

      routes.put("/cursos/:id/assinatura", { bodyLimit: 1024 * 1024 }, async (request) => {
        const course = await datedCourseOf(request);
        const signature = parseSignature(request.body?.png ?? null);
        if (signature) {
          // A PNG that PDFKit cannot read would break every certificate.
          await renderCertificate({ course: { ...course, signature }, name: "-", code: "-", validationUrl: publicUrl }).catch(() => {
            throw new CertificateError("ASSINATURA_INVALIDA", 400, "signature");
          });
        }
        await repository.setSignature(course.id, signature);
        return details(course.id);
      });

      routes.get("/cursos/:id/previa.pdf", async (request, reply) => {
        const course = await datedCourseOf(request);
        const code = `${course.code_prefix}-${course.event_date.slice(0, 4)}-MODELO`;
        const pdf = await renderCertificate({
          course,
          name: "Nome Completo do Aluno",
          code,
          validationUrl: publicUrl,
        });
        return sendPdf(reply, pdf, "previa.pdf", "inline");
      });

      routes.post("/cursos/:id/alunos", async (request) => {
        const course = await courseOf(request);
        const input = Array.isArray(request.body?.names) ? request.body.names : [];
        const students = input.filter((line) => String(line ?? "").trim()).map(parseStudentLine);
        if (students.length === 0) throw new CertificateError("CAMPO_OBRIGATORIO", 400, "names");
        if (students.length > MAX_NAMES) throw new CertificateError("LISTA_LONGA", 400, "names");
        const status = normalizeStatus(request.body?.status ?? "enrolled");
        // Pasting the same list again adds the new names and the e-mails that were missing.
        for (const { name, email } of students) {
          const enrolled = await repository.listParticipants(course.id);
          const sameName = enrolled.find((person) => person.name.toLowerCase() === name.toLowerCase() && (!email || !person.email || person.email === email));
          const owner = email ? await repository.findStudentByEmail(email) : null;
          if (owner) {
            if (!enrolled.some((person) => person.student_id === owner.id)) await enroll(course.id, owner.id, status);
          } else if (sameName) {
            if (email) await repository.updateStudent(sameName.student_id, { name: sameName.name, email });
          } else {
            await enroll(course.id, await repository.insertStudent({ name, email }), status);
          }
        }
        return details(course.id);
      });

      /** Enrolls a student who is already registered. */
      routes.post("/cursos/:id/matriculas", async (request) => {
        const course = await courseOf(request);
        const student = await studentOf(request.body?.studentId);
        const status = normalizeStatus(request.body?.status ?? "enrolled");
        const enrolled = await repository.listParticipants(course.id);
        if (enrolled.some((person) => person.student_id === student.id)) throw new CertificateError("JA_MATRICULADO", 409);
        await enroll(course.id, student.id, status);
        return details(course.id);
      });

      /** Saves the roll call of one day, for everyone who is enrolled. */
      routes.put("/cursos/:id/chamada", async (request) => {
        const course = await datedCourseOf(request);
        const date = String(request.body?.date ?? "");
        if (!isValidDate(date) || date > dbNow().slice(0, 10)) throw new CertificateError("DATA_CHAMADA_INVALIDA", 400, "date");
        if (!(await repository.listCourseDays(course.id)).some((day) => day.date === date)) throw new CertificateError("DIA_FORA_DO_CURSO", 400, "date");
        const present = new Set(Array.isArray(request.body?.present) ? request.body.present : []);
        const entries = (await repository.listParticipants(course.id))
          .filter((person) => IN_CLASS.has(person.status))
          .map((person) => ({ participantId: person.id, present: present.has(person.id) }));
        if (entries.length === 0) throw new CertificateError("SEM_MATRICULADOS", 409);
        await repository.saveAttendance(date, entries);
        return details(course.id);
      });

      routes.delete("/cursos/:id/chamada/:date", async (request) => {
        const course = await courseOf(request);
        if (!isValidDate(request.params.date)) throw new CertificateError("DATA_CHAMADA_INVALIDA", 400, "date");
        await repository.deleteAttendance(course.id, request.params.date);
        return details(course.id);
      });

      /** Finishes the enrollment of who was present on every class day, once all of them have a roll call. */
      routes.post("/cursos/:id/finalizar", async (request) => {
        const course = await datedCourseOf(request);
        const classes = classesFrom(await repository.listAttendance(course.id));
        const days = await repository.listCourseDays(course.id);
        if (!days.every((day) => classes.some(({ date }) => date === day.date))) throw new CertificateError("CHAMADA_INCOMPLETA", 409);
        for (const person of await repository.listParticipants(course.id)) {
          const always = classes.every((day) => day.present.includes(person.id));
          if (person.status === "enrolled" && always) await repository.setStatus(person.id, "finished");
        }
        return details(course.id);
      });

      // Content: sections with texts, links and files, on a page of its own
      async function sectionOf(request) {
        const id = parseId(request.params.id);
        const section = id ? await repository.findSection(id) : null;
        if (!section) throw new CertificateError("SECAO_NAO_ENCONTRADA", 404);
        return section;
      }
      async function materialOf(request) {
        const id = parseId(request.params.id);
        const material = id ? await repository.findMaterial(id) : null;
        if (!material) throw new CertificateError("MATERIAL_NAO_ENCONTRADO", 404);
        return material;
      }
      async function content(courseId) {
        const { id, name, self_paced: selfPaced } = await repository.findSignupCourse(courseId);
        const materials = await repository.listMaterials(courseId);
        const sections = await repository.listSections(courseId);
        return {
          ok: true,
          course: { id, name, self_paced: selfPaced },
          sections: sections.map((section) => ({ ...section, items: materials.filter((item) => item.section_id === section.id) })),
        };
      }
      function directionOf(request) {
        const direction = request.body?.direction;
        if (direction !== "up" && direction !== "down") throw new CertificateError("REQUISICAO_INVALIDA", 400, "direction");
        return direction;
      }
      // Room for the longest text with accents and escapes in the JSON.
      const longText = { bodyLimit: COURSE_TEXT_MAX * 4 };

      routes.get("/cursos/:id/conteudo", async (request) => content((await courseOf(request)).id));

      routes.post("/cursos/:id/secoes", async (request) => {
        const course = await courseOf(request);
        await repository.insertSection(course.id, normalizeTitle(request.body?.title));
        return content(course.id);
      });

      routes.patch("/secoes/:id", async (request) => {
        const section = await sectionOf(request);
        const { title, hidden } = request.body ?? {};
        await repository.updateSection(section.id, {
          title: title === undefined ? section.title : normalizeTitle(title),
          hidden: typeof hidden === "boolean" ? hidden : Boolean(section.hidden),
        });
        return content(section.course_id);
      });

      routes.post("/secoes/:id/mover", async (request) => {
        const section = await sectionOf(request);
        const ids = (await repository.listSections(section.course_id)).map(({ id }) => id);
        await repository.orderSections(moveId(ids, section.id, directionOf(request)));
        return content(section.course_id);
      });

      routes.delete("/secoes/:id", async (request) => {
        const section = await sectionOf(request);
        await repository.deleteSection(section.id);
        return content(section.course_id);
      });

      routes.post("/secoes/:id/textos", longText, async (request) => {
        const section = await sectionOf(request);
        const itemId = await repository.insertText(section, normalizeText(request.body));
        return { ...(await content(section.course_id)), itemId };
      });

      routes.post("/secoes/:id/links", async (request) => {
        const section = await sectionOf(request);
        await repository.insertLink(section, normalizeLink(request.body));
        return content(section.course_id);
      });

      /** The materials of the other courses, for the panel to search. */
      routes.get("/cursos/:id/biblioteca", async (request) => ({ ok: true, materials: await repository.listLibrary((await courseOf(request)).id) }));

      /** Shows in this section materials of other courses. Each one is at most once in a course. */
      routes.post("/secoes/:id/vinculos", async (request) => {
        const section = await sectionOf(request);
        const ids = [...new Set(Array.isArray(request.body?.materials) ? request.body.materials : [])];
        if (ids.length === 0) throw new CertificateError("CAMPO_OBRIGATORIO", 400, "materials");
        const available = new Set((await repository.listLibrary(section.course_id)).map((item) => item.id));
        if (!ids.every((id) => available.has(id))) throw new CertificateError("MATERIAL_NAO_ENCONTRADO", 404);
        await repository.linkMaterials(section, ids);
        return content(section.course_id);
      });

      /** The body is the file itself; the rest is in the query. */
      routes.addContentTypeParser("application/octet-stream", { parseAs: "buffer" }, async (request, body) => body);
      const beforeUpload = async (request, reply) => {
        // Checked before the body too: only the admin makes the server receive a large file.
        if (!(await guard(request, reply))) return reply;
      };
      routes.post("/imagens", { bodyLimit: IMAGE_MAX_BYTES, onRequest: beforeUpload }, async (request, reply) => {
        const image = normalizeImage(request.body);
        await repository.insertImage(image);
        return reply.code(201).send({ ok: true, url: `/api/imagens/${image.id}` });
      });
      routes.post("/secoes/:id/arquivos", { bodyLimit: MATERIAL_MAX_BYTES, onRequest: beforeUpload }, async (request) => {
        const section = await sectionOf(request);
        await repository.insertFile(section, normalizeFile({ title: request.query.titulo, fileName: request.query.nome, description: request.query.descricao }, request.body));
        return content(section.course_id);
      });

      routes.get("/materiais/:id", async (request, reply) => {
        const material = await materialOf(request);
        if (!material.file_name) throw new CertificateError("MATERIAL_NAO_ENCONTRADO", 404);
        return sendMaterial(reply, material, repository.readFile(material.id));
      });

      routes.get("/materiais/:id/texto", async (request) => {
        const material = await materialOf(request);
        if (!material.is_text) throw new CertificateError("MATERIAL_NAO_ENCONTRADO", 404);
        return { ok: true, text: await repository.findText(material.id) };
      });

      /** Changes what was sent: the title, the text or the address, whether it is hidden, and the section. */
      routes.patch("/materiais/:id", longText, async (request) => {
        const material = await materialOf(request);
        const { title = material.title, text, url, description = material.description, hidden, sectionId } = request.body ?? {};
        let changes = { title: normalizeTitle(title), description: normalizeDescription(description) };
        if (material.is_text && text !== undefined) changes = normalizeText({ title, text });
        if (material.url && url !== undefined) changes = normalizeLink({ title, url, description });
        if (typeof hidden === "boolean") changes.hidden = hidden ? 1 : 0;
        const target = sectionId === undefined ? material.section_id : parseId(sectionId);
        const section = target ? await repository.findSection(target) : null;
        if (section?.course_id !== material.course_id) throw new CertificateError("SECAO_NAO_ENCONTRADA", 404);
        await repository.updateMaterial(material.id, changes);
        if (section.id !== material.section_id) await repository.moveToSection(material.id, section.id);
        return content(material.course_id);
      });

      routes.post("/materiais/:id/mover", async (request) => {
        const material = await materialOf(request);
        const ids = (await repository.listMaterials(material.course_id)).filter((item) => item.section_id === material.section_id).map(({ id }) => id);
        await repository.orderMaterials(moveId(ids, material.id, directionOf(request)));
        return content(material.course_id);
      });

      routes.delete("/materiais/:id", async (request) => {
        const material = await materialOf(request);
        await repository.deleteMaterial(material.id);
        return content(material.course_id);
      });

      // Students
      routes.get("/alunos", studentList);

      routes.post("/alunos", async (request, reply) => {
        const student = { name: normalizeName(request.body?.name), email: normalizeEmail(request.body?.email) };
        const profile = normalizeProfile(request.body, { today: dbNow().slice(0, 10) });
        await checkEmailFree(student.email);
        const id = await repository.insertStudent(student);
        await repository.updateProfile(id, profile);
        return reply.code(201).send({ ok: true, id });
      });

      routes.get("/alunos/:id", async (request) => {
        const student = await studentOf(request.params.id);
        const twoFactor = Boolean((await repository.findTwoFactor(student.id))?.enabled_at_ms);
        return { ok: true, student: { ...profileOf(student), id: student.id, two_factor: twoFactor, news: Boolean(student.news), has_password: student.has_password, approval: student.approval } };
      });

      routes.post("/alunos/:id/aprovar", async (request) => {
        const student = await studentOf(request.params.id);
        await repository.approveStudent(student.id);
        if (mailer && student.email && student.approval === "waiting") {
          await mailer.sendMail(buildApprovalEmail({ name: student.name, email: student.email, url: `${publicUrl}/entrar`, ...mail })).catch((error) => {
            logError(request, error, "Falha ao avisar da aprovação");
            throw new CertificateError("APROVADO_SEM_AVISO", 502);
          });
        }
        return studentList();
      });

      routes.put("/alunos/:id", async (request) => {
        const student = await studentOf(request.params.id);
        const profile = normalizeProfile(request.body, { today: dbNow().slice(0, 10) });
        const input = { name: normalizeName(request.body?.name), email: normalizeEmail(request.body?.email) };
        const emailChanged = await saveStudent(student, input);
        await repository.updateProfile(student.id, profile);
        // Without the field, the student's own choice stays.
        const { news } = request.body;
        if (typeof news === "boolean" && news !== toAnswer(student.news)) await repository.setNews(student.id, news, dbNow());
        // The record is saved either way; the panel says whether the code went out.
        const codeSent = emailChanged && (await invite(request, { ...student, ...input }, "changed").then(() => true, () => false));
        return { ok: true, emailChanged, codeSent };
      });

      routes.delete("/alunos/:id", async (request) => {
        const student = await studentOf(request.params.id);
        if (!(await repository.deleteStudent(student.id))) throw new CertificateError("ALUNO_COM_CURSO", 409);
        return studentList();
      });

      /** For a student who lost both the phone and the recovery codes. */
      routes.delete("/alunos/:id/duas-etapas", async (request) => {
        const student = await studentOf(request.params.id);
        await repository.deleteTwoFactor(student.id);
        request.log.warn({ studentId: student.id }, "Verificação em duas etapas do aluno desativada pelo painel");
        return { ok: true };
      });

      routes.post("/alunos/:id/convite", async (request) => {
        await invite(request, await studentOf(request.params.id));
        return studentList();
      });

      /** New password: the student creates it with the code; the current one works until then. */
      routes.post("/alunos/:id/senha", async (request) => {
        const student = await studentOf(request.params.id);
        // Without a password yet, what is missing is the first access.
        await invite(request, student, student.has_password ? "reset" : "invitation");
        return { ok: true };
      });

      // Enrollments
      routes.patch("/matriculas/:id", async (request) => {
        const participant = await participantOf(request);
        const status = normalizeStatus(request.body?.status);
        if (participant.code && status !== "finished") throw new CertificateError("JA_EMITIDO", 409);
        await repository.setStatus(participant.id, status);
        // Confirming who signed up alone is also approving them.
        if (IN_CLASS.has(status)) await repository.approveStudent(participant.student_id);
        // Going back from "finished" only corrects the panel: the student was already enrolled.
        const confirmed = status === "enrolled" && !IN_CLASS.has(participant.status);
        // The status is saved either way; the panel says whether the notice went out.
        const notice = confirmed ? await notifyEnrollment(request, participant) : null;
        return { ...(await details(participant.course_id)), notice };
      });

      routes.get("/matriculas/:id/comprovante", async (request, reply) => {
        const receipt = await repository.findReceipt((await participantOf(request)).id);
        if (!receipt) throw new CertificateError("COMPROVANTE_NAO_ENCONTRADO", 404);
        return sendReceipt(reply, receipt);
      });

      routes.delete("/matriculas/:id", async (request) => {
        const participant = await participantOf(request);
        if (!(await repository.deleteParticipant(participant.id))) throw new CertificateError("JA_EMITIDO", 409);
        return details(participant.course_id);
      });

      routes.post("/matriculas/:id/revogar", async (request) => {
        const participant = await participantOf(request);
        if (!participant.code) throw new CertificateError("NAO_EMITIDO", 409);
        await repository.setRevoked(participant.id, request.body?.revoked === false ? null : dbNow());
        return details(participant.course_id);
      });

      routes.post("/matriculas/:id/enviar", async (request) => {
        const participant = await participantOf(request);
        if (!participant.code) throw new CertificateError("NAO_EMITIDO", 409);
        if (participant.revoked_at) throw new CertificateError("REVOGADO", 409);
        if (!participant.email) throw new CertificateError("SEM_EMAIL", 409);
        await sendCertificate(request, {
          course: await repository.findCourse(participant.course_id),
          name: participant.name,
          email: participant.email,
          code: participant.code,
          url: validationUrl(participant.code),
        });
        await repository.setEmailed(participant.id, dbNow());
        return details(participant.course_id);
      });

      /** Tells one student that the class days changed. The days were already saved; `previous` has the ones from before. */
      routes.post("/matriculas/:id/nova-data", async (request) => {
        const previous = parsePreviousDays(request.body?.previous);
        const { course_id: courseId, name, email, status } = await participantOf(request);
        const course = await repository.findCourse(courseId);
        if (course.self_paced) throw new CertificateError("CURSO_LIVRE", 409);
        if (isOver(course)) throw new CertificateError("CURSO_ENCERRADO", 409);
        if (status !== "pending" && status !== "enrolled") throw new CertificateError("FORA_DO_CURSO", 409);
        if (!email) throw new CertificateError("SEM_EMAIL", 409);
        const change = scheduleChange(previous, await repository.listCourseDays(courseId));
        if (!change) throw new CertificateError("DATA_SEM_MUDANCA", 409);
        if (!mailer) throw new CertificateError("EMAIL_DESLIGADO", 503);
        try {
          await mailer.sendMail(buildScheduleEmail({ course, change, name, email, url: `${publicUrl}/entrar`, ...mail }));
        } catch (error) {
          logError(request, error, "Falha ao avisar da nova data");
          throw new CertificateError("ERRO_ENVIO", 502);
        }
        return { ok: true };
      });

      /** Sends the sample certificate, to check the message before the class gets it. */
      routes.post("/cursos/:id/email-teste", async (request) => {
        const course = await datedCourseOf(request);
        const email = normalizeEmail(request.body?.email);
        if (!email) throw new CertificateError("CAMPO_OBRIGATORIO", 400, "email");
        await sendCertificate(request, {
          course,
          name: "Nome Completo do Aluno",
          email,
          code: `${course.code_prefix}-${course.event_date.slice(0, 4)}-MODELO`,
          url: publicUrl,
        });
        return details(course.id);
      });

      /** Issues for everyone who finished and has no certificate yet. */
      routes.post("/cursos/:id/emitir", async (request) => {
        const course = await datedCourseOf(request);
        if (course.end_date > dbNow().slice(0, 10)) throw new CertificateError("CURSO_NAO_REALIZADO", 409);
        const participants = await repository.listParticipants(course.id);
        for (const participant of participants) {
          if (participant.status !== "finished" || participant.code) continue;
          for (let attempt = 1; ; attempt += 1) {
            try {
              await repository.issue(participant.id, {
                code: createCode(course.code_prefix, course.event_date),
                issuedAt: dbNow(),
              });
              break;
            } catch (error) {
              // The drawn code already exists: draw another.
              if (error?.code !== "ER_DUP_ENTRY" || attempt === 5) throw error;
            }
          }
        }
        return details(course.id);
      });
    };
    await scope.register(protectedRoutes, { prefix: "/api/admin/certificados" });
  });

  app.all("/api/*", async (request, reply) => fail(reply, 404, "NAO_ENCONTRADO"));

  // --- Pages
  if (!distDir || !fs.existsSync(path.join(distDir, "index.html"))) {
    app.log.warn("dist/index.html não encontrado: servindo apenas a API (rode npm run build).");
    return app;
  }

  await app.register(fastifyStatic, {
    root: distDir,
    dotfiles: "deny",
    index: false,
    cacheControl: false,
    setHeaders(reply, filePath) {
      let cache = "public, max-age=86400";
      if (filePath.endsWith(".html")) cache = "no-cache";
      else if (filePath.split(path.sep).includes("assets")) cache = "public, max-age=31536000, immutable";
      reply.header("Cache-Control", cache);
    },
  });

  const sendPage = (reply) => reply.sendFile("index.html");
  app.get("/", async (request, reply) => sendPage(reply));

  /** The page of a course, with its own title in the preview that WhatsApp shows of the link. */
  const indexHtml = fs.readFileSync(path.join(distDir, "index.html"), "utf8");
  app.get("/inscricao/:id", async (request, reply) => {
    const course = await findOpenCourse(request.params.id).catch((error) => {
      logError(request, error, "Falha ao ler o curso da inscrição");
      return null;
    });
    reply.header("Cache-Control", "no-cache");
    if (!course) return sendPage(reply.header("X-Robots-Tag", "noindex"));
    const days = await repository.listCourseDays(course.id);
    return reply.type("text/html; charset=utf-8").send(signupHtml(indexHtml, course, days));
  });

  app.setNotFoundHandler(async (request, reply) => {
    const { pathname } = new URL(request.url, "http://localhost");
    const wantsPage = (request.method === "GET" || request.method === "HEAD") && !path.extname(pathname);
    if (!wantsPage) return reply.code(404).type("text/plain").send("Não encontrado");
    // Certificates carry names: only who has the link should find them.
    reply.header("X-Robots-Tag", "noindex");
    return sendPage(reply);
  });

  return app;
}
