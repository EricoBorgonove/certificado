import fastifyCookie from "@fastify/cookie";
import {
  burnPasswordCheck,
  createLoginThrottle,
  createSessionStore,
  hashToken,
  safeEqual,
  SESSION_COOKIE,
  SESSION_COOKIE_PATH,
  verifyPassword,
} from "./auth.js";
import { isAllowedOrigin } from "./security.js";

export const MUTATING = new Set(["POST", "PUT", "PATCH", "DELETE"]);
const CSRF_HEADER = "x-csrf-token";

function wait(ms) {
  return ms > 0 ? new Promise((resolve) => setTimeout(resolve, ms)) : Promise.resolve();
}

export function fail(reply, status, error, field) {
  return reply.code(status).send(field ? { ok: false, error, field } : { ok: false, error });
}

/**
 * The login, one for the admin and the students, and the logout and session
 * of the admin. Returns `guard`, which every admin route calls first.
 *
 * Changes that alter data must come from this application itself
 * (Origin/Referer) and, once logged in, carry the session's token in
 * X-CSRF-Token.
 */
export async function registerAdminAuth(app, options) {
  const {
    repository,
    // Students: findStudentByEmail and the sessions of studentAuth.js.
    findStudentByEmail,
    students,
    // Second step of a student: "ok", "required" or "invalid" (twoFactor.js).
    checkStudentCode,
    // Throws when the request did not come from a person (turnstile.js).
    requireHuman,
    production = false,
    allowedOrigins = [],
    now = Date.now,
    loginLimit = { limit: 5, windowMs: 15 * 60 * 1000 },
    // Looser per address (IP): a whole class shares one network.
    loginIpLimit = { limit: 50, windowMs: 15 * 60 * 1000 },
    // Slows down password guessing.
    loginFailureDelayMs = 250,
    session: sessionOptions = {},
    logError,
  } = options;

  await app.register(fastifyCookie);

  // A DELETE may carry "Content-Type: application/json" with no body. Fastify's own parser (with its prototype
  // poisoning protection) still handles every non-empty body.
  const parseJson = app.getDefaultJsonParser("error", "error");
  app.removeContentTypeParser("application/json");
  app.addContentTypeParser("application/json", { parseAs: "string" }, (request, body, done) =>
    body === "" ? done(null, {}) : parseJson(request, body, done),
  );

  const sessions = createSessionStore({ repository, now, ...sessionOptions });
  const ipThrottle = createLoginThrottle({ ...loginIpLimit, now });
  const userThrottle = createLoginThrottle({ ...loginLimit, now });

  const cookieOptions = {
    path: SESSION_COOKIE_PATH,
    httpOnly: true,
    secure: production,
    sameSite: "lax",
  };

  app.addHook("onRequest", async (request, reply) => {
    reply.header("Cache-Control", "no-store");
  });

  function originOk(request) {
    return isAllowedOrigin(request.headers, { allowedOrigins });
  }

  function csrfOk(request, session) {
    return safeEqual(request.headers[CSRF_HEADER], session.csrfToken);
  }

  const describe = ({ user, csrfToken }) => ({ ok: true, authenticated: true, user, csrfToken });

  async function openSession(request, reply, userId) {
    // A new id on every login (no session fixation).
    await sessions.destroy(request.cookies[SESSION_COOKIE]);
    const { token } = await sessions.create(userId);
    reply.setCookie(SESSION_COOKIE, token, { ...cookieOptions, maxAge: Math.floor(sessions.absoluteMs / 1000) });
    return describe(await sessions.read(token));
  }

  /** Entrance from the site's panel, which already asked for the password and the code. */
  app.post("/api/admin/acesso", async (request, reply) => {
    if (!originOk(request)) return fail(reply, 403, "ORIGEM_INVALIDA");
    try {
      const userId = await repository.takeTicket(hashToken(String(request.body?.ticket ?? "")), now());
      if (!userId) return fail(reply, 401, "ACESSO_INVALIDO");
      request.log.info({ account: "admin" }, "Acesso pelo painel do site");
      return reply.send(await openSession(request, reply, userId));
    } catch (error) {
      logError(request, error, "Falha no acesso pelo painel do site");
      return fail(reply, 500, "LOGIN_ERRO");
    }
  });

  app.all("/api/entrar", async (request, reply) => {
    if (request.method !== "POST") return fail(reply, 405, "METHOD_NOT_ALLOWED");
    if (!originOk(request)) return fail(reply, 403, "ORIGEM_INVALIDA");

    const body = request.body && typeof request.body === "object" ? request.body : {};
    const username = typeof body.username === "string" ? body.username.trim() : "";
    const password = typeof body.password === "string" ? body.password : "";
    if (!username || !password) return fail(reply, 400, "CREDENCIAIS_OBRIGATORIAS");

    const ipKey = request.ip || "unknown";
    if (ipThrottle.isBlocked(ipKey)) return fail(reply, 429, "MUITAS_TENTATIVAS");
    await requireHuman(request);

    let takeBack = () => {};
    try {
      const tooLong = username.length > 254 || Buffer.byteLength(password) > 1024;
      const user = tooLong ? null : await repository.findUserByUsername(username);
      // Not a user of the admin: the e-mail may be a student's.
      const student = tooLong || user ? null : await findStudentByEmail(username.toLowerCase());
      // By account, not by what was typed: the database ignores case and accents in the user name.
      const userKey = user ? `admin:${user.id}` : student ? `student:${student.id}` : username.toLowerCase();
      if (ipThrottle.isBlocked(ipKey) || userThrottle.isBlocked(userKey)) return fail(reply, 429, "MUITAS_TENTATIVAS");
      ipThrottle.fail(ipKey);
      userThrottle.fail(userKey);
      takeBack = () => {
        ipThrottle.undo(ipKey);
        userThrottle.undo(userKey);
      };
      const passwordHash = Number(user?.is_active) === 1 ? user.password_hash : student?.password_hash;
      const valid = passwordHash ? await verifyPassword(password, passwordHash) : await burnPasswordCheck(password);

      if (!valid) {
        request.log.warn({ account: user ? "admin" : student ? "aluno" : "desconhecida" }, "Login recusado");
        await wait(loginFailureDelayMs);
        // Same answer for unknown user, wrong password and inactive user.
        return fail(reply, 401, "LOGIN_INVALIDO");
      }

      const secondStep = student ? await checkStudentCode(student.id, body.code) : "ok";
      if (secondStep === "invalid") {
        request.log.warn({ account: "aluno" }, "Código de verificação recusado");
        await wait(loginFailureDelayMs);
        return fail(reply, 401, "CODIGO_2FA_INVALIDO", "code");
      }
      takeBack();
      if (secondStep === "required") return fail(reply, 401, "CODIGO_2FA_NECESSARIO", "code");
      userThrottle.clear(userKey);
      // Each account has its own cookie: one login does not end the other.
      if (student) {
        await students.open(reply, student.id);
        return reply.send({ ok: true, role: "student" });
      }
      request.log.info({ account: "admin" }, "Login no painel");
      return reply.send({ ...(await openSession(request, reply, Number(user.id))), role: "admin" });
    } catch (error) {
      takeBack();
      logError(request, error, "Falha no login");
      return fail(reply, 500, "LOGIN_ERRO");
    }
  });

  app.all("/api/admin/logout", async (request, reply) => {
    if (request.method !== "POST") return fail(reply, 405, "METHOD_NOT_ALLOWED");
    if (!originOk(request)) return fail(reply, 403, "ORIGEM_INVALIDA");

    try {
      const token = request.cookies[SESSION_COOKIE];
      const session = await sessions.read(token);
      if (session && !csrfOk(request, session)) return fail(reply, 403, "CSRF_INVALIDO");
      await sessions.destroy(token);
    } catch (error) {
      logError(request, error, "Falha no logout do admin");
    }
    reply.clearCookie(SESSION_COOKIE, cookieOptions);
    return reply.send({ ok: true, authenticated: false });
  });

  app.all("/api/admin/session", async (request, reply) => {
    if (request.method !== "GET") return fail(reply, 405, "METHOD_NOT_ALLOWED");
    try {
      const token = request.cookies[SESSION_COOKIE];
      const session = await sessions.read(token);
      if (!session) {
        if (token) reply.clearCookie(SESSION_COOKIE, cookieOptions);
        return reply.send({ ok: true, authenticated: false, user: null });
      }
      return reply.send(describe(session));
    } catch (error) {
      logError(request, error, "Falha ao ler a sessão do admin");
      return fail(reply, 500, "ADMIN_SESSAO_ERRO");
    }
  });

  // Every protected route: session first, then, for changes, the origin
  // and the CSRF token. Returns the session, or null once it has answered.
  async function guard(request, reply) {
    const session = await sessions.read(request.cookies[SESSION_COOKIE]);
    if (!session) {
      fail(reply, 401, "ADMIN_NAO_AUTENTICADO");
      return null;
    }
    if (MUTATING.has(request.method)) {
      if (!originOk(request)) {
        fail(reply, 403, "ORIGEM_INVALIDA");
        return null;
      }
      if (!csrfOk(request, session)) {
        fail(reply, 403, "CSRF_INVALIDO");
        return null;
      }
    }
    return session;
  }

  return { guard };
}
