import fs from "node:fs";
import path from "node:path";
import Fastify, { LogController } from "fastify";
import fastifyCompress from "@fastify/compress";
import fastifyStatic from "@fastify/static";
import { unavailableRepository } from "./db.js";
import { nowAt } from "./time.js";
import { createRateLimiter } from "./rateLimit.js";
import { fail, registerAdminAuth } from "./adminAuth.js";
import { securityHeaders } from "./security.js";
import { renderCertificate } from "./pdf.js";
import { registerStudentAuth } from "./studentAuth.js";
import { buildCertificateEmail } from "./email.js";
import { CertificateError, createCode, normalizeCode, normalizeCourse, normalizeEmail, normalizeName, parseId, parseSignature, parseStudentLine } from "./rules.js";

const MAX_NAMES = 300;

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
    reply.headers(headers);
    return payload;
  });
  await app.register(fastifyCompress, { global: true });

  const dbNow = () => nowAt(timezone, new Date(now()));
  const validationUrl = (code) => `${publicUrl}/c/${code}`;
  const logError = (request, error, message) =>
    request.log.error({ err: { name: error?.name, code: error?.code, message: String(error?.message).slice(0, 300) } }, message);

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

  // --- Student area: the courses and certificates of who is logged in.
  await app.register(async (scope) => {
    const { readEmail } = await registerStudentAuth(scope, {
      repository,
      mailer,
      mail,
      production,
      allowedOrigins,
      now,
      logError,
      ...student,
    });

    scope.get("/api/aluno", async (request) => {
      const email = await readEmail(request);
      if (!email) return { ok: true, authenticated: false };
      const today = dbNow().slice(0, 10);
      const statusOf = (item) => {
        if (item.revoked_at) return "revoked";
        if (item.code) return "valid";
        return item.event_date > today ? "upcoming" : "pending";
      };
      const courses = (await repository.listStudentCourses(email)).map((item) => {
        const status = statusOf(item);
        const course = {
          id: item.id,
          status,
          name: item.name,
          course: item.course,
          date: item.event_date,
          place: item.place,
          hours: item.hours,
        };
        if (status !== "valid") return course;
        return { ...course, code: item.code, issuedAt: item.issued_at.slice(0, 10), url: validationUrl(item.code), linkedinOrganizationId };
      });
      return { ok: true, authenticated: true, email, courses };
    });
  });

  // --- Admin
  await app.register(async (scope) => {
    const { guard } = await registerAdminAuth(scope, {
      repository: authRepository,
      production,
      allowedOrigins,
      now,
      logError,
      ...admin,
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
      async function participantOf(request) {
        const id = parseId(request.params.id);
        const participant = id ? await repository.findParticipant(id) : null;
        if (!participant) throw new CertificateError("ALUNO_NAO_ENCONTRADO", 404);
        return participant;
      }
      async function details(id) {
        const { signature, ...course } = await repository.findCourse(id);
        return {
          ok: true,
          course: { ...course, has_signature: Boolean(signature) },
          participants: await repository.listParticipants(id),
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
        const id = await repository.insertCourse(normalizeCourse(request.body));
        return reply.code(201).send(await details(id));
      });

      routes.get("/cursos/:id", async (request) => details((await courseOf(request)).id));

      routes.put("/cursos/:id", async (request) => {
        const course = await courseOf(request);
        await repository.updateCourse(course.id, normalizeCourse(request.body));
        return details(course.id);
      });

      routes.put("/cursos/:id/assinatura", { bodyLimit: 1024 * 1024 }, async (request) => {
        const course = await courseOf(request);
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
        const course = await courseOf(request);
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
        // Pasting the same list again adds the new names and the e-mails that were missing.
        const existing = await repository.listParticipants(course.id);
        const known = new Map(existing.map((participant) => [participant.name.toLowerCase(), participant]));
        for (const student of students) {
          const key = student.name.toLowerCase();
          const current = known.get(key);
          if (!current) await repository.insertParticipant(course.id, student);
          else if (current.id && !current.email && student.email) {
            await repository.updateParticipant(current.id, { ...current, email: student.email });
          }
          known.set(key, { ...current, email: current?.email || student.email });
        }
        return details(course.id);
      });

      routes.patch("/alunos/:id", async (request) => {
        const participant = await participantOf(request);
        const attended = request.body?.attended ?? Boolean(participant.attended);
        if (participant.code && !attended) throw new CertificateError("JA_EMITIDO", 409);
        await repository.updateParticipant(participant.id, {
          name: request.body?.name === undefined ? participant.name : normalizeName(request.body.name),
          email: request.body?.email === undefined ? participant.email : normalizeEmail(request.body.email),
          attended: Boolean(attended),
        });
        return details(participant.course_id);
      });

      routes.delete("/alunos/:id", async (request) => {
        const participant = await participantOf(request);
        if (!(await repository.deleteParticipant(participant.id))) throw new CertificateError("JA_EMITIDO", 409);
        return details(participant.course_id);
      });

      routes.post("/alunos/:id/revogar", async (request) => {
        const participant = await participantOf(request);
        if (!participant.code) throw new CertificateError("NAO_EMITIDO", 409);
        await repository.setRevoked(participant.id, request.body?.revoked === false ? null : dbNow());
        return details(participant.course_id);
      });

      routes.post("/alunos/:id/enviar", async (request) => {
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

      /** Sends the sample certificate, to check the message before the class gets it. */
      routes.post("/cursos/:id/email-teste", async (request) => {
        const course = await courseOf(request);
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

      /** Issues for everyone who attended and has no certificate yet. */
      routes.post("/cursos/:id/emitir", async (request) => {
        const course = await courseOf(request);
        if (course.event_date > dbNow().slice(0, 10)) throw new CertificateError("CURSO_NAO_REALIZADO", 409);
        const participants = await repository.listParticipants(course.id);
        for (const participant of participants) {
          if (!participant.attended || participant.code) continue;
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
