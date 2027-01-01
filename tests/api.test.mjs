import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { beforeEach, describe, test } from "node:test";
import bcrypt from "bcryptjs";
import { buildCertificatesApp } from "../server/app.js";
import { hashToken } from "../server/auth.js";
import { createLeakChecker } from "../server/leakedPassword.js";
import { isValidCpf, normalizeProfile } from "../server/profile.js";
import { CODE_PATTERN, createCode, longDate, longPeriod, normalizeCode, normalizeCourse, parseStudentLine } from "../server/rules.js";
import { createTurnstileVerifier } from "../server/turnstile.js";
import { schemaStatements } from "../server/repository.js";
import { stepAt, toBase32, totpAt } from "../server/twoFactor.js";
import { passwordError } from "../shared/password.js";
import { scheduleChange } from "../shared/schedule.js";
import { youtubeEmbedUrl } from "../shared/video.js";
import { createMemoryAuth, createMemoryCertificates } from "./memoryRepository.mjs";

const HOST = "certificados.borgonove.com";
const PASSWORD = "senha-correta-123";
const HASH = bcrypt.hashSync(PASSWORD, 4);
const PNG = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8/5+hHgAHggJ/PchI7wAAAABJRU5ErkJggg==";
const COURSE = {
  name: "Imersão em Escrita Científica com IA",
  completion_text: "pela conclusão da",
  days: [{ date: "2027-01-08", start: "08:00", end: "17:00" }],
  place: "Manaus (AM)",
  hours: 8,
  content: "",
  instructor_name: "Érico Borgonove",
  instructor_role: "Instrutor, Borgonove Tech",
  code_prefix: "IEC",
};

describe("regras", () => {
  test("o código tem prefixo, ano do curso e parte aleatória sem caracteres ambíguos", () => {
    const codes = new Set(Array.from({ length: 200 }, () => createCode("IEC", "2027-01-08")));
    assert.equal(codes.size, 200);
    for (const code of codes) {
      assert.match(code, CODE_PATTERN);
      assert.match(code, /^IEC-2027-[2-9A-HJKMNP-Z]{6}$/);
    }
  });

  test("aceita o código em minúsculas, com espaços ou travessão", () => {
    assert.equal(normalizeCode(" iec-2027-7k4m9q "), "IEC-2027-7K4M9Q");
    assert.equal(normalizeCode("IEC–2027–7K4M9Q"), "IEC-2027-7K4M9Q");
    assert.equal(normalizeCode("IEC-2027"), null);
    assert.equal(normalizeCode("../../etc/passwd"), null);
  });

  test("valida os dados do curso", () => {
    assert.equal(normalizeCourse({ ...COURSE, code_prefix: "iec" }).code_prefix, "IEC");
    for (const [field, value] of [["name", " "], ["days", []], ["days", [{ date: "2027-02-30", start: "08:00", end: "17:00" }]], ["days", [{ date: "2027-01-08", start: "17:00", end: "08:00" }]], ["days", [COURSE.days[0], COURSE.days[0]]], ["hours", 0], ["hours", 1.5], ["code_prefix", "I-C"], ["content", "a".repeat(601)]]) {
      assert.throws(() => normalizeCourse({ ...COURSE, [field]: value }), (error) => error.field === field);
    }
    assert.equal(longDate("2027-01-08"), "8 de janeiro de 2027");
    assert.equal(longDate("2027-03-01"), "1º de março de 2027");
    assert.equal(longPeriod("2027-01-08", "2027-01-08"), "8 de janeiro de 2027");
    assert.equal(longPeriod("2027-01-08", "2027-01-10"), "8 a 10 de janeiro de 2027");
    assert.equal(longPeriod("2027-01-30", "2027-02-01"), "30 de janeiro a 1º de fevereiro de 2027");
    assert.equal(longPeriod("2026-12-30", "2027-01-02"), "30 de dezembro de 2026 a 2 de janeiro de 2027");
  });

  test("lê nome e e-mail em uma linha", () => {
    for (const line of ["Ana Souza; Ana@Exemplo.com", "Ana Souza, ana@exemplo.com", "Ana Souza <ana@exemplo.com>", "Ana Souza\tana@exemplo.com"]) {
      assert.deepEqual(parseStudentLine(line), { name: "Ana Souza", email: "ana@exemplo.com" });
    }
    assert.deepEqual(parseStudentLine("Ana  Souza"), { name: "Ana Souza", email: null });
    assert.throws(() => parseStudentLine("Ana Souza; ana@exemplo"), (error) => error.code === "EMAIL_INVALIDO");
    assert.throws(() => parseStudentLine("ana@exemplo.com"), (error) => error.field === "name");
  });

  test("valida CPF, telefone, CEP, estado e data de nascimento", () => {
    // Made-up number with valid check digits.
    assert.ok(isValidCpf("12345678909"));
    for (const cpf of ["12345678900", "11111111111", "123"]) assert.equal(isValidCpf(cpf), false);
    const options = { today: "2027-01-08" };
    const saved = normalizeProfile({ cpf: "123.456.789-09", phone: "+55 (92) 91234-5678", zip: "69000-000", state: "am", birth_date: "2000-02-29" }, options);
    assert.deepEqual([saved.cpf, saved.phone, saved.zip, saved.state, saved.birth_date, saved.city], ["12345678909", "92912345678", "69000000", "AM", "2000-02-29", null]);
    for (const [field, value] of [["cpf", "123.456.789-00"], ["phone", "1234"], ["phone2", "0"], ["zip", "69"], ["state", "XX"], ["birth_date", "2027-01-08"], ["city", "a".repeat(81)]]) {
      assert.throws(() => normalizeProfile({ [field]: value }, options), (error) => error.field === field);
    }
    assert.throws(() => normalizeProfile({}, { ...options, complete: true }), (error) => error.code === "CAMPO_OBRIGATORIO");
  });

  test("a senha não pode ser só dados do aluno, datas, sequências e palavras comuns", () => {
    const student = { name: "José Araújo", email: "ze.araujo@exemplo.com", cpf: "12345678909", phone: "92987614325" };
    for (const password of ["josearaujo1", "JOSÉ-Araújo-2027", "cpf12345678909", "a92987614325", "jose987614325", "Manaus@2026", "abcdef123456", "987654321abc", "15/03/1998 ze"]) {
      assert.equal(passwordError(password, student), "SENHA_FRACA", password);
    }
    for (const password of ["tapioca-lua-42", "Rio negro 7 barcos", "x9KqT2mVw4", "José gosta de 3 cafés"]) assert.equal(passwordError(password, student), null, password);
    assert.equal(passwordError("josearaujo1", null), null);
    assert.equal(passwordError("a1".repeat(40)), "SENHA_LONGA");
  });

  test("o esquema cria só as tabelas dos certificados", () => {
    const statements = schemaStatements();
    assert.equal(statements.length, 15);
    for (const statement of statements) assert.match(statement, /^CREATE TABLE IF NOT EXISTS cert_/);
  });
});

describe("senhas vazadas", () => {
  const PASSWORD_HASH = createHash("sha1").update("tapioca-lua-42").digest("hex").toUpperCase();
  function checker(answer) {
    const urls = [];
    const errors = [];
    const isLeaked = createLeakChecker({
      logError: (error) => errors.push(error.message),
      fetchImpl: async (url) => {
        urls.push(url);
        return answer();
      },
    });
    return { isLeaked, urls, errors };
  }

  test("consulta só o começo do hash e ignora as linhas de preenchimento", async () => {
    const other = `${"0".repeat(35)}:7`;
    const leaked = checker(() => new Response(`${other}\r\n${PASSWORD_HASH.slice(5)}:29`));
    assert.equal(await leaked.isLeaked("tapioca-lua-42"), true);
    assert.deepEqual(leaked.urls, [`https://api.pwnedpasswords.com/range/${PASSWORD_HASH.slice(0, 5)}`]);
    assert.equal(await leaked.isLeaked("outra-senha-boa-7"), false);
    assert.equal(await checker(() => new Response(`${other}\r\n${PASSWORD_HASH.slice(5)}:0`)).isLeaked("tapioca-lua-42"), false);
  });

  test("se o serviço falhar, a senha segue e o erro fica no log", async () => {
    for (const answer of [() => Promise.reject(new Error("sem rede")), () => new Response("", { status: 503 })]) {
      const { isLeaked, errors } = checker(answer);
      assert.equal(await isLeaked("tapioca-lua-42"), false);
      assert.equal(errors.length, 1);
    }
  });
});

describe("Cloudflare Turnstile", () => {
  /** Verifier whose Cloudflare gives this answer. */
  function verifier(answer) {
    const requests = [];
    const errors = [];
    const verify = createTurnstileVerifier({
      secret: "segredo",
      logError: (error) => errors.push(error.message),
      fetchImpl: async (url, { body }) => {
        requests.push(Object.fromEntries(body));
        return answer();
      },
    });
    return { verify, requests, errors };
  }

  test("aceita só o token que a Cloudflare confirma", async () => {
    const valid = verifier(() => Response.json({ success: true }));
    assert.equal(await valid.verify("token", "10.0.0.1"), true);
    assert.deepEqual(valid.requests, [{ secret: "segredo", response: "token", remoteip: "10.0.0.1" }]);
    for (const token of [undefined, "", 1, "a".repeat(2049)]) assert.equal(await valid.verify(token), false);
    assert.equal(valid.requests.length, 1);
    const used = verifier(() => Response.json({ success: false, "error-codes": ["timeout-or-duplicate"] }));
    assert.equal(await used.verify("token"), false);
    assert.deepEqual(used.errors, []);
  });

  test("falha da Cloudflare ou da chave não tranca o acesso e fica no log", async () => {
    const failures = [
      () => Promise.reject(new Error("sem rede")),
      () => new Response("fora do ar", { status: 502 }),
      () => Response.json({ success: false, "error-codes": ["invalid-input-secret"] }, { status: 400 }),
    ];
    for (const answer of failures) {
      const { verify, errors } = verifier(answer);
      assert.equal(await verify("token"), true);
      assert.equal(errors.length, 1);
    }
  });

  test("login, primeiro acesso e cadastro exigem a verificação", async () => {
    const sent = [];
    const app = await buildCertificatesApp({
      mailer: { sendMail: async (message) => sent.push(message) },
      mail: { from: "contato@borgonove.com" },
      authRepository: createMemoryAuth({ username: "erico", passwordHash: HASH }),
      repository: createMemoryCertificates(),
      logger: false,
      turnstileSecret: "segredo",
      fetchImpl: async (url, { body }) => Response.json({ success: body.get("response") === "pessoa" }),
      admin: { loginFailureDelayMs: 0 },
    });
    const post = (url, payload) => app.inject({ method: "POST", url, headers: { host: HOST, origin: `https://${HOST}` }, payload });
    for (const [url, payload] of [
      ["/api/entrar", { username: "erico", password: PASSWORD }],
      ["/api/aluno/cadastro/novo", { name: "Ana Souza", email: "ana@exemplo.com" }],
      ["/api/aluno/senha/pedir", { email: "ana@exemplo.com" }],
    ]) {
      const before = sent.length;
      for (const turnstileToken of [undefined, "robo"]) {
        const refused = await post(url, { ...payload, turnstileToken });
        assert.deepEqual([refused.statusCode, refused.json().error], [403, "CAPTCHA_INVALIDO"]);
        assert.equal(refused.headers["set-cookie"], undefined);
      }
      await new Promise((resolve) => setImmediate(resolve));
      assert.equal(sent.length, before);
      assert.equal((await post(url, { ...payload, turnstileToken: "pessoa" })).statusCode, 200);
      await new Promise((resolve) => setImmediate(resolve));
    }
    assert.equal(sent.length, 2);
  });
});

function cookieOf(response, name = "borgonove_aluno") {
  return [response.headers["set-cookie"]].flat().find((cookie) => cookie.startsWith(`${name}=`)).split(";")[0];
}

describe("API", () => {
  let app;
  let clock;
  let session;
  let mailer;
  let authRepository;

  beforeEach(async () => {
    clock = Date.parse("2027-01-08T21:00:00Z");
    authRepository = createMemoryAuth({ username: "erico", passwordHash: HASH });
    mailer = {
      sent: [],
      async sendMail(message) {
        if (this.failure) throw this.failure;
        this.sent.push(message);
      },
    };
    app = await buildCertificatesApp({
      mailer,
      mail: { from: "contato@borgonove.com", replyTo: "contato@borgonove.com", notifyTo: "painel@borgonove.com" },
      authRepository,
      repository: createMemoryCertificates(),
      logger: false,
      now: () => clock,
      // The tests never reach Pwned Passwords.
      fetchImpl: async (url) => {
        const known = createHash("sha1").update("vazada-tapioca-7").digest("hex").toUpperCase();
        return new Response(url.endsWith(known.slice(0, 5)) ? `${known.slice(5)}:29` : "");
      },
      lookupLimit: { limit: 10, windowMs: 60_000 },
      admin: { loginFailureDelayMs: 0 },
    });
    const login = await app.inject({
      method: "POST",
      url: "/api/entrar",
      headers: { host: HOST, origin: `https://${HOST}` },
      payload: { username: "erico", password: PASSWORD },
    });
    session = { cookie: cookieOf(login, "borgonove_admin"), csrf: login.json().csrfToken };
  });

  function call(method, url, payload, headers = {}) {
    return app.inject({
      method,
      url: `/api/admin/certificados/${url}`,
      headers: { host: HOST, origin: `https://${HOST}`, cookie: session.cookie, "x-csrf-token": session.csrf, ...headers },
      payload,
    });
  }

  /** The id of a new section, the last one of the course. */
  async function addSection(courseId, title = "Aula 1") {
    return (await call("POST", `cursos/${courseId}/secoes`, { title })).json().sections.at(-1).id;
  }

  function upload(sectionId, fileName, content, headers = {}) {
    const query = new URLSearchParams({ titulo: "Slides", nome: fileName });
    return call("POST", `secoes/${sectionId}/arquivos?${query}`, Buffer.from(content), { "content-type": "application/octet-stream", ...headers });
  }

  const TWO_DAYS = [{ date: "2027-01-07", start: "18:00", end: "22:00" }, ...COURSE.days];

  async function courseWith(names, data = {}) {
    const { course } = (await call("POST", "cursos", { ...COURSE, ...data })).json();
    const { participants } = (await call("POST", `cursos/${course.id}/alunos`, { names })).json();
    return { course, participants };
  }

  async function issueFor(name) {
    const { course, participants } = await courseWith([name]);
    await call("PATCH", `matriculas/${participants[0].id}`, { status: "finished" });
    const issued = (await call("POST", `cursos/${course.id}/emitir`)).json();
    return { course, person: issued.participants[0] };
  }

  test("o bilhete do painel do site abre uma sessão, uma vez e dentro do prazo", async () => {
    const access = (ticket, origin = `https://${HOST}`) =>
      app.inject({ method: "POST", url: "/api/admin/acesso", headers: { host: HOST, origin }, payload: { ticket } });
    const issue = (ticket) => authRepository.tickets.set(hashToken(ticket), { expiresAtMs: clock + 60_000 });

    issue("bilhete-1");
    assert.equal((await access("bilhete-1", "https://outro.com")).statusCode, 403);
    const opened = await access("bilhete-1");
    assert.equal(opened.statusCode, 200);
    const cookie = cookieOf(opened, "borgonove_admin");
    const courses = await app.inject({ url: "/api/admin/certificados/cursos", headers: { host: HOST, cookie } });
    assert.equal(courses.statusCode, 200);
    // The site keeps the same kind of hash in the same table: its cookie must not open this panel.
    assert.equal(await authRepository.findSession(hashToken(cookie.split("=")[1])), null);

    issue("bilhete-2");
    clock += 60_000;
    for (const refused of ["bilhete-1", "bilhete-2", "", undefined]) {
      const response = await access(refused);
      assert.deepEqual([response.statusCode, response.json().error, response.headers["set-cookie"]], [401, "ACESSO_INVALIDO", undefined]);
    }
  });

  test("entrar como aluno não derruba o login do admin", async () => {
    const access = await courseWith(["Ana Souza; ana@exemplo.com"]).then(() => askCode("ana@exemplo.com"));
    await student("POST", "/senha", { code: access.code, password: "tapioca-da-ana-7" });
    const response = await app.inject({ method: "POST", url: "/api/entrar", headers: { host: HOST, origin: `https://${HOST}`, cookie: session.cookie }, payload: { username: "ana@exemplo.com", password: "tapioca-da-ana-7" } });
    assert.equal(response.json().role, "student");
    assert.deepEqual([response.headers["set-cookie"]].flat().map((value) => value.split("=")[0]), ["borgonove_aluno"]);
  });

  test("o painel exige login e token", async () => {
    assert.equal((await call("GET", "cursos", undefined, { cookie: "" })).statusCode, 401);
    assert.equal((await call("POST", "cursos", COURSE, { "x-csrf-token": "x" })).statusCode, 403);
    assert.equal((await call("POST", "cursos", COURSE, { origin: "https://outro.com" })).statusCode, 403);
    assert.deepEqual((await call("GET", "cursos")).json(), { ok: true, courses: [] });
  });

  test("emite só para quem finalizou e a consulta mostra só os dados do certificado", async () => {
    const { course, participants } = await courseWith(["Ana  Souza", "Bruno Lima", "", "ana souza"]);
    assert.deepEqual(participants.map((person) => person.name), ["Ana Souza", "Bruno Lima"]);
    await call("PATCH", `matriculas/${participants[0].id}`, { status: "finished" });
    const issued = (await call("POST", `cursos/${course.id}/emitir`)).json().participants;
    assert.match(issued[0].code, CODE_PATTERN);
    assert.equal(issued[1].code, null);

    const response = await app.inject(`/api/certificados/${issued[0].code.toLowerCase()}`);
    assert.deepEqual(response.json(), {
      ok: true,
      status: "valid",
      code: issued[0].code,
      name: "Ana Souza",
      course: COURSE.name,
      date: "2027-01-08",
      endDate: "2027-01-08",
      place: "Manaus (AM)",
      hours: 8,
      content: "",
      instructor: "Érico Borgonove",
      issuedAt: "2027-01-08",
      url: `https://certificados.borgonove.com/c/${issued[0].code}`,
      linkedinOrganizationId: "",
    });
    assert.equal(response.headers["cache-control"], "no-store");

    const again = (await call("POST", `cursos/${course.id}/emitir`)).json().participants;
    assert.equal(again[0].code, issued[0].code);
  });

  test("não emite antes da data do curso", async () => {
    const { course, participants } = await courseWith(["Ana Souza"]);
    await call("PATCH", `matriculas/${participants[0].id}`, { status: "finished" });
    clock = Date.parse("2027-01-07T21:00:00Z");
    const response = await call("POST", `cursos/${course.id}/emitir`);
    assert.equal(response.json().error, "CURSO_NAO_REALIZADO");
  });

  test("PDF: uma página, com ou sem assinatura", async () => {
    const { course, person } = await issueFor("Ana Souza");
    const pdf = await app.inject(`/api/certificados/${person.code}/pdf`);
    assert.equal(pdf.headers["content-type"], "application/pdf");
    assert.equal(pdf.rawPayload.subarray(0, 5).toString(), "%PDF-");
    assert.match(pdf.rawPayload.toString("latin1"), /\/Count 1\b/);

    assert.equal((await call("PUT", `cursos/${course.id}/assinatura`, { png: PNG })).json().course.has_signature, true);
    assert.equal((await app.inject(`/api/certificados/${person.code}/pdf`)).statusCode, 200);
    assert.equal((await call("PUT", `cursos/${course.id}/assinatura`, { png: "bm90IGEgcG5n" })).json().error, "ASSINATURA_INVALIDA");
    const preview = await call("GET", `cursos/${course.id}/previa.pdf`);
    assert.match(preview.headers["content-disposition"], /^inline/);
  });

  test("certificado emitido não some: só pode ser cancelado, e cancelado não mostra o nome", async () => {
    const { person } = await issueFor("Ana Souza");
    assert.equal((await call("DELETE", `matriculas/${person.id}`)).statusCode, 409);
    assert.equal((await call("PATCH", `matriculas/${person.id}`, { status: "canceled" })).statusCode, 409);
    await call("POST", `matriculas/${person.id}/revogar`);
    assert.deepEqual((await app.inject(`/api/certificados/${person.code}`)).json(), { ok: true, status: "revoked", code: person.code });
    assert.equal((await app.inject(`/api/certificados/${person.code}/pdf`)).statusCode, 410);
    await call("POST", `matriculas/${person.id}/revogar`, { revoked: false });
    assert.equal((await app.inject(`/api/certificados/${person.code}`)).json().status, "valid");
  });

  test("envia o link e o PDF por e-mail, e registra só o que foi enviado", async () => {
    const { course, person } = await issueFor("Ana <b> Souza");
    assert.equal((await call("POST", `matriculas/${person.id}/enviar`)).json().error, "SEM_EMAIL");
    assert.equal((await call("PUT", `alunos/${person.student_id}`, { name: person.name, email: "ana@" })).json().error, "EMAIL_INVALIDO");
    await call("PUT", `alunos/${person.student_id}`, { name: person.name, email: "ana@exemplo.com" });

    mailer.failure = new Error("recusado");
    assert.equal((await call("POST", `matriculas/${person.id}/enviar`)).json().error, "ERRO_ENVIO");
    assert.equal((await call("GET", `cursos/${course.id}`)).json().participants[0].emailed_at, null);

    mailer.failure = null;
    const after = (await call("POST", `matriculas/${person.id}/enviar`)).json();
    assert.equal(after.participants[0].emailed_at, "2027-01-08 18:00:00");
    const [message] = mailer.sent;
    assert.deepEqual(message.envelope, { from: "contato@borgonove.com", to: "ana@exemplo.com" });
    assert.match(message.text, new RegExp(`/c/${person.code}\\n`));
    assert.equal(message.attachments[0].content.subarray(0, 5).toString(), "%PDF-");
    assert.ok(!JSON.stringify((await app.inject(`/api/certificados/${person.code}`)).json()).includes("exemplo.com"));

    await call("POST", `matriculas/${person.id}/revogar`);
    assert.equal((await call("POST", `matriculas/${person.id}/enviar`)).json().error, "REVOGADO");
    assert.equal((await call("POST", `matriculas/${person.id}/enviar`, undefined, { cookie: "" })).statusCode, 401);
  });

  test("colar a lista de novo completa os e-mails que faltavam", async () => {
    const { course } = await courseWith(["Ana Souza"]);
    const { participants } = (await call("POST", `cursos/${course.id}/alunos`, { names: ["ana souza; ana@exemplo.com", "Bruno Lima; bruno@exemplo.com"] })).json();
    assert.deepEqual(participants.map((person) => [person.name, person.email]), [["Ana Souza", "ana@exemplo.com"], ["Bruno Lima", "bruno@exemplo.com"]]);
  });

  test("o teste de e-mail usa o modelo", async () => {
    const { course } = await courseWith(["Ana Souza"]);
    assert.equal((await call("POST", `cursos/${course.id}/email-teste`, { email: "" })).statusCode, 400);
    assert.equal((await call("POST", `cursos/${course.id}/email-teste`, { email: "erico@exemplo.com" })).statusCode, 200);
    assert.match(mailer.sent[0].text, /IEC-2027-MODELO/);
  });

  function student(method, url, payload, headers = {}) {
    return app.inject({ method, url: `/api/aluno${url}`, headers: { host: HOST, origin: `https://${HOST}`, ...headers }, payload });
  }
  function signIn(username, password) {
    return app.inject({ method: "POST", url: "/api/entrar", headers: { host: HOST, origin: `https://${HOST}` }, payload: { username, password } });
  }

  test("tentativas simultâneas não passam do limite, e acertar não gasta tentativa", async () => {
    for (let i = 0; i < 8; i += 1) assert.equal((await signIn("erico", PASSWORD)).statusCode, 200);
    const results = await Promise.all(Array.from({ length: 12 }, () => signIn("erico", "errada")));
    assert.equal(results.filter(({ statusCode }) => statusCode === 401).length, 5);
    assert.equal((await signIn("erico", PASSWORD)).statusCode, 429);
  });

  test("senhas fáceis são recusadas sem gastar o código", async () => {
    await courseWith(["Ana Souza; ana@exemplo.com"]);
    const { code } = await askCode("ana@exemplo.com");
    const refused = async (password) => (await student("POST", "/senha", { code, password })).json().error;
    assert.equal(await refused("tapioca-7"), "SENHA_CURTA");
    for (const password of ["12345678909", "tapioca-com-queijo"]) assert.equal(await refused(password), "SENHA_SEM_MISTURA");
    for (const password of ["Senha12345", "aaaaaaaaa1", "Borgonove@2027", "qwerty123456", "Ana.Souza.99", "ana15031998"]) assert.equal(await refused(password), "SENHA_FRACA", password);
    assert.equal(await refused("vazada-tapioca-7"), "SENHA_VAZADA");
    assert.equal((await student("POST", "/senha", { code: "AAAA-AAAA", password: "vazada-tapioca-7" })).json().error, "CODIGO_INVALIDO");
    assert.equal((await student("POST", "/senha", { code, password: "tapioca-da-ana-7" })).json().ok, true);
  });

  test("enquanto o e-mail não é confirmado, a mensagem não repete o nome digitado", async () => {
    await student("POST", "/cadastro/novo", { name: "golpe.com Silva", email: "vitima@exemplo.com" });
    await askCode("vitima@exemplo.com");
    assert.equal(mailer.sent.length, 2);
    for (const { text } of mailer.sent) assert.doesNotMatch(text, /golpe/);
  });

  async function askCode(email) {
    const before = mailer.sent.length;
    const response = await student("POST", "/senha/pedir", { email });
    // The message goes out after the answer.
    await new Promise((resolve) => setImmediate(resolve));
    return { response, code: mailer.sent.length > before ? mailer.sent.at(-1).text.match(/Código: (\S+)/)[1] : null };
  }
  async function createPassword(email, password = "tapioca-da-ana-7") {
    const { code } = await askCode(email);
    return cookieOf(await student("POST", "/senha", { code, password }));
  }

  test("o aluno cria a senha pelo código, entra no mesmo login e vê só os próprios cursos", async () => {
    const { course, participants } = await courseWith(["Ana Souza; ana@exemplo.com", "Bruno Lima; bruno@exemplo.com"]);
    assert.equal((await signIn("ana@exemplo.com", "tapioca-da-ana-7")).statusCode, 401);
    await createPassword("Ana@Exemplo.com ");

    const login = await signIn("Ana@exemplo.com", "tapioca-da-ana-7");
    assert.deepEqual(login.json(), { ok: true, role: "student" });
    const ana = { cookie: cookieOf(login) };
    const area = (await student("GET", "", undefined, ana)).json();
    assert.deepEqual([area.student.name, area.courses.map((item) => [item.course, item.status, item.code])], ["Ana Souza", [[COURSE.name, "enrolled", undefined]]]);

    await call("PATCH", `matriculas/${participants[0].id}`, { status: "finished" });
    const { code } = (await call("POST", `cursos/${course.id}/emitir`)).json().participants[0];
    assert.equal((await student("GET", "", undefined, ana)).json().courses[0].code, code);
    await call("POST", `matriculas/${participants[0].id}/revogar`);
    const [revoked] = (await student("GET", "", undefined, ana)).json().courses;
    assert.deepEqual([revoked.revoked, revoked.code], [true, undefined]);

    await student("POST", "/sair", {}, ana);
    assert.deepEqual((await student("GET", "", undefined, ana)).json(), { ok: true, authenticated: false });
  });

  describe("duas etapas do aluno", () => {
    const EMAIL = "ana@exemplo.com";
    const SENHA = "tapioca-da-ana-7";
    const twoSteps = (cookie, body) => student(body ? "POST" : "GET", "/duas-etapas", body, { cookie });
    const enter = (code, password = SENHA) =>
      app.inject({ method: "POST", url: "/api/entrar", headers: { host: HOST, origin: `https://${HOST}` }, payload: { username: EMAIL, password, code } });
    /** Turned on, with the clock already in the next code. */
    async function turnOn() {
      const { participants } = await courseWith([`Ana Souza; ${EMAIL}`]);
      const old = await createPassword(EMAIL);
      const { secret, qrCode } = (await twoSteps(old, { action: "start", password: SENHA })).json();
      assert.match(qrCode, /^data:image\/png/);
      const confirmed = await twoSteps(old, { action: "confirm", code: totpAt(secret, stepAt(clock)) });
      clock += 30_000;
      return { id: participants[0].student_id, old, cookie: cookieOf(confirmed), recoveryCodes: confirmed.json().recoveryCodes, codeNow: () => totpAt(secret, stepAt(clock)) };
    }

    test("o código segue a RFC 6238", () => {
      const secret = toBase32(Buffer.from("12345678901234567890"));
      assert.deepEqual([59, 1111111109, 20000000000].map((seconds) => totpAt(secret, stepAt(seconds * 1000))), ["287082", "081804", "353130"]);
    });

    test("é opcional: começar sem confirmar, ou não ativar, não muda o login", async () => {
      await courseWith([`Ana Souza; ${EMAIL}`]);
      const cookie = await createPassword(EMAIL);
      assert.equal((await twoSteps(cookie)).json().enabled, false);
      assert.equal((await twoSteps(cookie, { action: "start", password: "errada" })).json().error, "SENHA_INCORRETA");
      assert.equal((await twoSteps(cookie, { action: "confirm", code: "123456" })).json().error, "CODIGO_2FA_INVALIDO");
      assert.equal((await twoSteps(cookie, { action: "start", password: SENHA })).statusCode, 200);
      assert.equal((await enter()).statusCode, 200);
      assert.equal((await student("GET", "/duas-etapas")).statusCode, 401);
      assert.equal((await student("POST", "/duas-etapas", { action: "start", password: SENHA }, { cookie, origin: "https://outro.com" })).statusCode, 403);
    });

    test("ativada, o login pede o código, que vale uma vez, e as outras sessões terminam", async () => {
      const { old, cookie, recoveryCodes, codeNow } = await turnOn();
      assert.equal(recoveryCodes.length, 8);
      assert.equal((await student("GET", "", undefined, { cookie: old })).json().authenticated, false);
      assert.deepEqual((await twoSteps(cookie)).json(), { ok: true, enabled: true, recoveryLeft: 8 });

      const asked = await enter();
      assert.deepEqual([asked.statusCode, asked.json().error, asked.headers["set-cookie"]], [401, "CODIGO_2FA_NECESSARIO", undefined]);
      // The wrong password says nothing about the second step.
      assert.equal((await enter(codeNow(), "errada")).json().error, "LOGIN_INVALIDO");
      const code = codeNow();
      assert.equal((await enter(code)).json().role, "student");
      assert.equal((await enter(code)).json().error, "CODIGO_2FA_INVALIDO");
      assert.equal((await enter(recoveryCodes[0].toLowerCase())).statusCode, 200);
      assert.equal((await enter(recoveryCodes[0])).json().error, "CODIGO_2FA_INVALIDO");
      assert.equal((await twoSteps(cookie)).json().recoveryLeft, 7);
    });

    test("errar o código tem limite; ser perguntado não gasta tentativa", async () => {
      const { codeNow } = await turnOn();
      for (let i = 0; i < 8; i += 1) assert.equal((await enter()).json().error, "CODIGO_2FA_NECESSARIO");
      for (let i = 0; i < 5; i += 1) assert.equal((await enter("ABCDE")).statusCode, 401);
      assert.equal((await enter(codeNow())).statusCode, 429);
    });

    test("trocar a senha pelo e-mail não pula a segunda etapa", async () => {
      const { codeNow } = await turnOn();
      const { code } = await askCode(EMAIL);
      const changed = await student("POST", "/senha", { code, password: "outro-tucuma-1" });
      assert.deepEqual([changed.json(), changed.headers["set-cookie"]], [{ ok: true, signedIn: false }, undefined]);
      assert.equal((await enter(undefined, "outro-tucuma-1")).json().error, "CODIGO_2FA_NECESSARIO");
      assert.equal((await enter(codeNow(), "outro-tucuma-1")).statusCode, 200);
    });

    test("desativar exige senha e código; o painel desativa para quem perdeu o celular", async () => {
      const { id, cookie, codeNow } = await turnOn();
      assert.equal((await twoSteps(cookie, { action: "disable", password: SENHA })).json().error, "CODIGO_2FA_INVALIDO");
      assert.equal((await twoSteps(cookie, { action: "disable", password: "errada", code: codeNow() })).json().error, "SENHA_INCORRETA");
      assert.equal((await call("GET", `alunos/${id}`)).json().student.two_factor, true);
      assert.equal((await call("DELETE", `alunos/${id}/duas-etapas`, undefined, { "x-csrf-token": "x" })).statusCode, 403);
      assert.equal((await call("DELETE", `alunos/${id}/duas-etapas`)).statusCode, 200);
      assert.equal((await call("GET", `alunos/${id}`)).json().student.two_factor, false);
      assert.equal((await enter()).statusCode, 200);
    });

    test("trocar o e-mail pelo painel também desativa: era de quem lia o endereço antigo", async () => {
      const { id } = await turnOn();
      await call("PUT", `alunos/${id}`, { name: "Ana Souza", email: "nova@exemplo.com" });
      assert.equal((await call("GET", `alunos/${id}`)).json().student.two_factor, false);
    });
  });

  test("a sessão do aluno não abre o painel", async () => {
    await courseWith(["Ana Souza; ana@exemplo.com"]);
    const cookie = await createPassword("ana@exemplo.com");
    for (const value of [cookie, cookie.replace("borgonove_aluno", "borgonove_admin")]) {
      assert.equal((await call("GET", "alunos", undefined, { cookie: value })).statusCode, 401);
    }
    assert.equal((await signIn("erico", PASSWORD)).json().role, "admin");
  });

  test("pedir o código não revela se o e-mail está cadastrado", async () => {
    await courseWith(["Ana Souza; ana@exemplo.com"]);
    const known = await askCode("ana@exemplo.com");
    const unknown = await askCode("outra@exemplo.com");
    mailer.failure = new Error("recusado");
    const failed = await askCode("ana@exemplo.com");
    for (const { response } of [known, unknown, failed]) assert.deepEqual([response.statusCode, response.json()], [200, { ok: true }]);
    assert.ok(known.code);
    assert.equal(unknown.code, null);
    assert.equal((await student("POST", "/senha/pedir", { email: "ana@exemplo.com" }, { origin: "https://outro.com" })).statusCode, 403);
    await askCode("ana@exemplo.com");
    await askCode("ana@exemplo.com");
    assert.equal((await askCode("ana@exemplo.com")).response.statusCode, 429);
  });

  test("o código vale uma vez e por 1 hora, e trocar a senha encerra as outras sessões", async () => {
    await courseWith(["Ana Souza; ana@exemplo.com"]);
    const old = { cookie: await createPassword("ana@exemplo.com") };
    const save = async (code, password) => (await student("POST", "/senha", { code, password })).json();

    const { code } = await askCode("ana@exemplo.com");
    assert.equal((await save(code, "curta")).error, "SENHA_CURTA");
    assert.equal((await save(code, "é".repeat(37))).error, "SENHA_LONGA");
    assert.equal((await save(code, "tucuma-novo-1")).ok, true);
    assert.equal((await save(code, "tucuma-novo-2")).error, "CODIGO_INVALIDO");
    assert.equal((await student("GET", "", undefined, old)).json().authenticated, false);

    const late = await askCode("ana@exemplo.com");
    clock += 60 * 60 * 1000;
    assert.equal((await save(late.code, "tucuma-novo-3")).error, "CODIGO_INVALIDO");
  });

  test("o painel manda o código para o aluno cadastrar uma nova senha", async () => {
    const { id } = (await call("POST", "alunos", { name: "Ana Souza", email: "ana@exemplo.com" })).json();
    const reset = (headers) => call("POST", `alunos/${id}/senha`, undefined, headers);
    // Without a password yet, it is the invitation.
    assert.equal((await reset()).statusCode, 200);
    assert.equal(mailer.sent.at(-1).subject, "Complete seu cadastro na Borgonove Tech");

    const old = { cookie: await createPassword("ana@exemplo.com") };
    const before = mailer.sent.length;
    assert.equal((await reset({ "x-csrf-token": "x" })).statusCode, 403);
    assert.equal(mailer.sent.length, before);
    assert.deepEqual((await reset()).json(), { ok: true });
    const { to, subject, text } = mailer.sent.at(-1);
    assert.deepEqual([to, subject], ["ana@exemplo.com", "Cadastre uma nova senha na Borgonove Tech"]);
    assert.match(text, /24 horas/);
    mailer.failure = new Error("recusado");
    assert.equal((await reset()).json().error, "ERRO_ENVIO");
    // The current password works until the student changes it.
    assert.equal((await signIn("ana@exemplo.com", "tapioca-da-ana-7")).statusCode, 200);

    clock += 23 * 60 * 60 * 1000;
    const code = text.match(/Código: (\S+)/)[1];
    assert.equal((await student("POST", "/senha", { code, password: "tucuma-novo-1" })).json().ok, true);
    assert.equal((await student("GET", "", undefined, old)).json().authenticated, false);
    assert.equal((await signIn("ana@exemplo.com", "tapioca-da-ana-7")).statusCode, 401);
    assert.equal((await signIn("ana@exemplo.com", "tucuma-novo-1")).statusCode, 200);
  });

  test("cadastro: e-mail único, convite, e trocar o e-mail derruba o acesso antigo", async () => {
    const add = (name, email) => call("POST", "alunos", { name, email });
    const ana = (await add("Ana Souza", "ana@exemplo.com")).json();
    assert.equal((await add("Outra Ana", "ANA@exemplo.com")).json().error, "EMAIL_EM_USO");
    assert.equal((await call("POST", `alunos/${ana.id}/convite`)).statusCode, 200);
    assert.match(mailer.sent.at(-1).text, /https:\/\/certificados\.borgonove\.com\/senha#/);

    const cookie = await createPassword("ana@exemplo.com");
    assert.equal((await call("GET", "alunos")).json().students[0].has_password, 1);
    const renamed = await call("PUT", `alunos/${ana.id}`, { name: "Ana Souza", email: "ana.souza@exemplo.com" });
    // The new address gets a code: it has to be confirmed again.
    assert.deepEqual(renamed.json(), { ok: true, emailChanged: true, codeSent: true });
    assert.deepEqual([mailer.sent.at(-1).to, mailer.sent.at(-1).subject], ["ana.souza@exemplo.com", "Confirme seu novo e-mail na Borgonove Tech"]);
    assert.equal((await student("GET", "", undefined, { cookie })).json().authenticated, false);
    assert.equal((await signIn("ana.souza@exemplo.com", "tapioca-da-ana-7")).statusCode, 401);

    // The same person in two courses is one student.
    const { course, participants } = await courseWith(["Ana S.; ana.souza@exemplo.com"]);
    assert.deepEqual([participants[0].student_id, participants[0].name], [ana.id, "Ana Souza"]);
    assert.equal((await call("POST", `cursos/${course.id}/matriculas`, { studentId: ana.id })).json().error, "JA_MATRICULADO");
    assert.equal((await call("DELETE", `alunos/${ana.id}`)).json().error, "ALUNO_COM_CURSO");
    await call("DELETE", `matriculas/${participants[0].id}`);
    assert.deepEqual((await call("DELETE", `alunos/${ana.id}`)).json().students, []);
  });

  const PROFILE = { cpf: "12345678909", birth_date: "2000-01-31", phone: "92912345678", zip: "69000000", street: "Rua Um", number: "10", district: "Centro", city: "Manaus", state: "AM" };

  test("autocadastro: confirma o e-mail, completa os dados e espera a aprovação", async () => {
    const signup = (name, email) => student("POST", "/cadastro/novo", { name, email });
    assert.equal((await signup("", "ana@exemplo.com")).json().field, "name");
    assert.deepEqual((await signup("Ana Souza", "ana@exemplo.com")).json(), { ok: true });
    await new Promise((resolve) => setImmediate(resolve));
    const code = mailer.sent.at(-1).text.match(/Código: (\S+)/)[1];
    assert.ok(!mailer.sent.at(-1).text.includes("Ana"));
    const ana = { cookie: cookieOf(await student("POST", "/senha", { code: code.toLowerCase().replace("-", " "), password: "tapioca-da-ana-7" })) };
    let area = (await student("GET", "", undefined, ana)).json();
    assert.deepEqual([area.approved, area.complete], [false, false]);

    const save = async (data, headers = ana) => (await student("PUT", "/cadastro", data, headers)).json();
    const data = { ...PROFILE, name: "Ana Maria Souza" };
    assert.equal((await save({ ...data, accepted: true }, {})).error, "NAO_AUTENTICADO");
    assert.equal((await save({ ...data, cpf: "", accepted: true })).field, "cpf");
    assert.equal((await save(data)).error, "ACEITE_OBRIGATORIO");
    assert.deepEqual(await save({ ...data, accepted: true, news: false, email: "outro@exemplo.com", approval: "approved" }), { ok: true });
    area = (await student("GET", "", undefined, ana)).json();
    assert.deepEqual([area.approved, area.complete, area.student.name, area.student.email], [false, true, "Ana Maria Souza", "ana@exemplo.com"]);

    const list = (await call("GET", "alunos")).json().students;
    assert.equal(list[0].approval, "waiting");
    assert.ok(!JSON.stringify(list).includes(PROFILE.cpf));
    assert.equal((await call("GET", `alunos/${list[0].id}`)).json().student.cpf, PROFILE.cpf);
    await call("POST", `alunos/${list[0].id}/aprovar`);
    assert.match(mailer.sent.at(-1).subject, /aprovado/);
    assert.equal((await student("GET", "", undefined, ana)).json().approved, true);

    // Signing up again with the same e-mail changes nothing: it sends the password code.
    assert.deepEqual((await signup("Outro Nome", "ana@exemplo.com")).json(), { ok: true });
    await new Promise((resolve) => setImmediate(resolve));
    assert.equal((await call("GET", "alunos")).json().students.length, 1);
    assert.match(mailer.sent.at(-1).subject, /senha/);
  });

  test("os dados pessoais não aparecem na validação, e o nome trava depois do certificado", async () => {
    const { person } = await issueFor("Ana Souza; ana@exemplo.com");
    const cookie = await createPassword("ana@exemplo.com");
    const data = { ...PROFILE, accepted: true, news: false };
    assert.equal((await student("PUT", "/cadastro", { ...data, name: "Outra" }, { cookie })).json().error, "NOME_BLOQUEADO");
    assert.equal((await student("PUT", "/cadastro", { ...data, name: "Ana Souza" }, { cookie })).json().ok, true);
    const shown = (await app.inject(`/api/certificados/${person.code}`)).body;
    for (const value of [PROFILE.cpf, PROFILE.phone, PROFILE.birth_date, "exemplo.com", "Centro"]) assert.ok(!shown.includes(value));
  });

  test("o aluno troca o e-mail só depois de confirmar o código no endereço novo", async () => {
    await courseWith(["Ana Souza; ana@exemplo.com", "Bruno Lima; bruno@exemplo.com"]);
    const cookie = await createPassword("ana@exemplo.com");
    const bruno = await createPassword("bruno@exemplo.com", "tapioca-do-bruno-7");
    const ask = async (email, password = "tapioca-da-ana-7", headers = { cookie }) => {
      const before = mailer.sent.length;
      const { error } = (await student("POST", "/email", { email, password }, headers)).json();
      await new Promise((resolve) => setImmediate(resolve));
      return { error, message: mailer.sent[before] };
    };
    const confirm = (code, headers = { cookie }) => student("POST", "/email/confirmar", { code }, headers);

    assert.equal((await ask("nova@exemplo.com", "tapioca-da-ana-7", {})).error, "NAO_AUTENTICADO");
    assert.equal((await ask("ana@exemplo.com")).error, "EMAIL_IGUAL");
    assert.equal((await ask("nova@exemplo.com", "errada")).error, "SENHA_INCORRETA");
    // An address of another student: same answer, no message.
    assert.deepEqual(await ask("bruno@exemplo.com"), { error: undefined, message: undefined });

    const { message } = await ask("Nova@Exemplo.com");
    assert.equal(message.to, "nova@exemplo.com");
    const code = message.text.match(/Código: (\S+)/)[1];
    assert.equal((await signIn("ana@exemplo.com", "tapioca-da-ana-7")).statusCode, 200);
    // The code works only for whoever asked, and never as a password code.
    assert.equal((await confirm(code, { cookie: bruno })).json().error, "CODIGO_INVALIDO");
    assert.equal((await student("POST", "/senha", { code, password: "outro-tucuma-2" })).json().error, "CODIGO_INVALIDO");

    const confirmed = await confirm(code);
    assert.equal(confirmed.json().ok, true);
    assert.equal((await student("GET", "", undefined, { cookie })).json().authenticated, false);
    assert.equal((await student("GET", "", undefined, { cookie: cookieOf(confirmed) })).json().student.email, "nova@exemplo.com");
    assert.equal((await signIn("nova@exemplo.com", "tapioca-da-ana-7")).statusCode, 200);
    assert.equal((await signIn("ana@exemplo.com", "tapioca-da-ana-7")).statusCode, 401);
    clock += 60 * 60 * 1000;
    const late = (await ask("outra@exemplo.com", "tapioca-da-ana-7", { cookie: cookieOf(confirmed) })).message.text.match(/Código: (\S+)/)[1];
    clock += 60 * 60 * 1000;
    assert.equal((await confirm(late, { cookie: cookieOf(confirmed) })).json().error, "CODIGO_INVALIDO");
  });

  test("o aluno informa o CPF uma vez; depois, só o painel altera", async () => {
    const { participants } = await courseWith(["Ana Souza; ana@exemplo.com"]);
    const cookie = await createPassword("ana@exemplo.com");
    const save = async (cpf) => (await student("PUT", "/cadastro", { ...PROFILE, name: "Ana Souza", accepted: true, news: false, cpf }, { cookie })).json();
    assert.equal((await save("123.456.789-09")).ok, true);
    const refused = await save("111.444.777-35");
    assert.deepEqual([refused.error, refused.field], ["CPF_BLOQUEADO", "cpf"]);
    assert.equal((await save("12345678909")).ok, true);
    const url = `alunos/${participants[0].student_id}`;
    await call("PUT", url, { ...PROFILE, name: "Ana Souza", email: "ana@exemplo.com", cpf: "111.444.777-35" });
    assert.equal((await call("GET", url)).json().student.cpf, "11144477735");
    assert.equal((await save("12345678909")).error, "CPF_BLOQUEADO");
  });

  test("matricular quem se cadastrou sozinho também aprova", async () => {
    await student("POST", "/cadastro/novo", { name: "Ana Souza", email: "ana@exemplo.com" });
    await new Promise((resolve) => setImmediate(resolve));
    await courseWith(["Ana Souza; ana@exemplo.com"]);
    assert.equal((await call("GET", "alunos")).json().students[0].approval, "approved");
  });

  const SIGNUP = { signup_open: true, schedule: "das 8h às 17h", address: "Rua Um, 10", price: "R$ 250", signup_note: "" };

  test("inscrição: só com o curso aberto e antes da data passar", async () => {
    const { course } = await courseWith(["Ana Souza"]);
    const page = async () => (await app.inject(`/api/inscricao/${course.id}`)).json();
    const configure = (data) => call("PUT", `cursos/${course.id}/inscricao`, { ...SIGNUP, ...data });
    assert.equal((await page()).error, "INSCRICAO_FECHADA");
    assert.equal((await configure({ price: " " })).json().field, "price");
    assert.equal((await configure({ price: "", signup_open: false })).statusCode, 200);
    assert.equal((await page()).error, "INSCRICAO_FECHADA");
    assert.equal((await configure({})).json().course.signup_open, 1);
    const shown = (await page()).course;
    assert.deepEqual([shown.name, shown.schedule, shown.address, shown.price], [COURSE.name, SIGNUP.schedule, SIGNUP.address, SIGNUP.price]);
    assert.deepEqual([shown.date, shown.endDate, shown.days], ["2027-01-08", "2027-01-08", COURSE.days]);
    assert.ok(!JSON.stringify(shown).includes("Ana"));
    // The days already tell the times: the text about them is optional.
    assert.equal((await configure({ schedule: "" })).json().course.signup_open, 1);

    // Editing the course keeps the sign-up as it is.
    await call("PUT", `cursos/${course.id}`, COURSE);
    assert.equal((await page()).ok, true);
    clock += 24 * 60 * 60 * 1000;
    assert.equal((await page()).error, "INSCRICAO_FECHADA");
    assert.equal((await student("POST", "/cadastro/novo", { name: "Bia Reis", email: "bia@exemplo.com", courseId: course.id })).json().error, "INSCRICAO_FECHADA");
    assert.equal((await call("PUT", `cursos/${course.id}/inscricao`, SIGNUP, { cookie: "" })).statusCode, 401);
  });

  test("inscrição: pré-matricula quem confirma o e-mail, uma vez, e matricular aprova o cadastro", async () => {
    const { course } = await courseWith(["Ana Souza"]);
    await call("PUT", `cursos/${course.id}/inscricao`, SIGNUP);
    const people = async () => (await call("GET", `cursos/${course.id}`)).json().participants;
    const signup = async (name, email) => {
      assert.deepEqual((await student("POST", "/cadastro/novo", { name, email, courseId: course.id })).json(), { ok: true });
      await new Promise((resolve) => setImmediate(resolve));
      return mailer.sent.at(-1).text.match(/Código: (\S+)/)[1];
    };
    const code = await signup("Bia Reis", "bia@exemplo.com");
    assert.equal((await people()).length, 1);
    const bia = { cookie: cookieOf(await student("POST", "/senha", { code, password: "tapioca-da-bia-7" })) };
    let area = (await student("GET", "", undefined, bia)).json();
    assert.deepEqual([area.approved, area.courses.map((item) => [item.courseId, item.status])], [false, [[course.id, "pending"]]]);

    // Again, by the page with the session and by a new code: still one enrollment, with its status.
    assert.equal((await student("POST", "/inscricao", { courseId: course.id }, bia)).json().ok, true);
    const enrollment = (await people()).find((person) => person.email === "bia@exemplo.com");
    await call("PATCH", `matriculas/${enrollment.id}`, { status: "enrolled" });
    const again = { cookie: cookieOf(await student("POST", "/senha", { code: await signup("Outro Nome", "bia@exemplo.com"), password: "tucuma-novo-1" })) };
    area = (await student("GET", "", undefined, again)).json();
    assert.deepEqual([area.approved, area.student.name, area.courses.map((item) => item.status)], [true, "Bia Reis", ["enrolled"]]);
    assert.equal((await people()).length, 2);

    assert.equal((await student("POST", "/inscricao", { courseId: course.id })).statusCode, 401);
    assert.equal((await student("POST", "/inscricao", { courseId: course.id }, { ...again, origin: "https://outro.com" })).statusCode, 403);
    // Closed after the code was sent: the account is created, without the enrollment.
    const late = await signup("Caio Dias", "caio@exemplo.com");
    await call("PUT", `cursos/${course.id}/inscricao`, { ...SIGNUP, signup_open: false });
    const caio = { cookie: cookieOf(await student("POST", "/senha", { code: late, password: "tapioca-do-caio-7" })) };
    assert.deepEqual((await student("GET", "", undefined, caio)).json().courses, []);
    assert.equal((await student("POST", "/inscricao", { courseId: course.id }, caio)).json().error, "INSCRICAO_FECHADA");
  });

  async function signUp(courseId, name, email, answers) {
    assert.equal((await student("POST", "/cadastro/novo", { name, email, courseId, ...answers })).statusCode, 200);
    await new Promise((resolve) => setImmediate(resolve));
    const code = mailer.sent.at(-1).text.match(/Código: (\S+)/)[1];
    return { cookie: cookieOf(await student("POST", "/senha", { code, password: "tapioca-do-rio-7" })) };
  }

  test("nova inscrição: avisa por e-mail uma vez, e a falha do aviso não atrapalha o aluno", async () => {
    const { course } = await courseWith(["Ana Souza"]);
    await call("PUT", `cursos/${course.id}/inscricao`, SIGNUP);
    const notices = () => mailer.sent.filter((message) => message.to === "painel@borgonove.com");
    const settle = () => new Promise((resolve) => setImmediate(resolve));

    // Only the confirmed e-mail counts: asking for the code tells nothing.
    await student("POST", "/cadastro/novo", { name: "Bia Reis", email: "bia@exemplo.com", courseId: course.id });
    await settle();
    assert.equal(notices().length, 0);
    const bia = await signUp(course.id, "Bia Reis", "bia@exemplo.com");
    await settle();
    assert.equal(notices().length, 1);
    assert.equal(notices()[0].subject, `Nova inscrição: Bia Reis em ${COURSE.name}`);
    assert.ok(notices()[0].text.includes(`https://certificados.borgonove.com/admin/cursos/${course.id}`));

    // Who is already in the course does not enter again.
    await student("POST", "/inscricao", { courseId: course.id }, bia);
    await settle();
    assert.equal(notices().length, 1);

    // Logged in, in another course, with the mail server down.
    const { course: free } = (await call("POST", "cursos", { self_paced: true, name: "Python livre" })).json();
    await call("PUT", `cursos/${free.id}/inscricao`, { signup_open: true });
    mailer.failure = new Error("recusado");
    assert.deepEqual((await student("POST", "/inscricao", { courseId: free.id }, bia)).json(), { ok: true });
    await settle();
    assert.equal((await student("GET", "", undefined, bia)).json().courses.length, 2);
  });

  test("pré-matrícula no site: o aluno recebe uma vez como combinar o pagamento, e no curso livre não", async () => {
    const { course } = (await call("POST", "cursos", COURSE)).json();
    await call("PUT", `cursos/${course.id}/inscricao`, SIGNUP);
    const received = () => mailer.sent.filter((message) => message.to === "bia@exemplo.com" && message.subject.startsWith("Pré-matrícula"));
    const settle = () => new Promise((resolve) => setImmediate(resolve));

    const bia = await signUp(course.id, "Bia Reis", "bia@exemplo.com");
    await settle();
    assert.equal(received().length, 1);
    for (const text of ["Data: 8 de janeiro de 2027, das 8h às 17h", "Valor: R$ 250", "WhatsApp (92) 98255-3114", "https://wa.me/5592982553114?text="]) assert.ok(received()[0].text.includes(text), text);

    // The area shows the price only to who still has to pay.
    const area = async () => (await student("GET", "", undefined, bia)).json().courses[0];
    assert.equal((await area()).price, "R$ 250");
    const [person] = (await call("GET", `cursos/${course.id}`)).json().participants;
    await call("PATCH", `matriculas/${person.id}`, { status: "enrolled" });
    assert.equal((await area()).price, undefined);

    await student("POST", "/inscricao", { courseId: course.id }, bia);
    const { course: free } = (await call("POST", "cursos", { self_paced: true, name: "Python livre" })).json();
    await call("PUT", `cursos/${free.id}/inscricao`, { signup_open: true });
    await student("POST", "/inscricao", { courseId: free.id }, bia);
    await settle();
    assert.equal(received().length, 1);
  });

  test("comprovante: o pré-matriculado envia, o painel vê e dá baixa", async () => {
    const { course } = (await call("POST", "cursos", COURSE)).json();
    await call("PUT", `cursos/${course.id}/inscricao`, SIGNUP);
    const settle = () => new Promise((resolve) => setImmediate(resolve));
    const bia = await signUp(course.id, "Bia Reis", "bia@exemplo.com");
    const caio = await signUp(course.id, "Caio Dias", "caio@exemplo.com");
    await settle();
    const own = async () => (await student("GET", "", undefined, bia)).json().courses[0];
    const { id, receiptAt } = await own();
    assert.equal(receiptAt, null);
    const send = (cookie, { name = "pix.pdf", content = "%PDF-1.7 comprovante", origin = `https://${HOST}`, to = id } = {}) =>
      app.inject({ method: "PUT", url: `/api/aluno/matriculas/${to}/comprovante?nome=${encodeURIComponent(name)}`, headers: { host: HOST, origin, "content-type": "application/octet-stream", ...cookie }, payload: Buffer.from(content) });

    // Only the owner, from this site, and only a PDF or an image.
    for (const [response, status, error] of [
      [await send({}), 401, "NAO_AUTENTICADO"],
      [await send(caio), 404, "MATRICULA_NAO_ENCONTRADA"],
      [await send(bia, { origin: "https://outro.com" }), 403, "ORIGEM_INVALIDA"],
      [await send(bia, { name: "pagina.html" }), 400, "TIPO_DE_ARQUIVO"],
      [await send(bia, { content: "<script>" }), 400, "TIPO_DE_ARQUIVO"],
      [await send(bia, { content: "" }), 400, "ARQUIVO_VAZIO"],
    ]) assert.deepEqual([response.statusCode, response.json().error], [status, error]);
    assert.equal((await call("GET", `matriculas/${id}/comprovante`)).statusCode, 404);
    assert.equal(mailer.sent.filter((message) => message.subject.startsWith("Comprovante")).length, 0);

    assert.deepEqual((await send(bia)).json(), { ok: true });
    await settle();
    const [notice] = mailer.sent.filter((message) => message.subject.startsWith("Comprovante"));
    assert.deepEqual([notice.to, notice.subject], ["painel@borgonove.com", `Comprovante recebido: Bia Reis em ${COURSE.name}`]);
    assert.ok(notice.text.includes(`https://certificados.borgonove.com/admin/cursos/${course.id}`));
    assert.equal((await own()).receiptAt, "2027-01-08");

    const file = await call("GET", `matriculas/${id}/comprovante`);
    assert.deepEqual([file.headers["content-type"], file.headers["cache-control"], file.body], ["application/pdf", "private, no-store", "%PDF-1.7 comprovante"]);
    assert.equal((await app.inject({ url: `/api/admin/certificados/matriculas/${id}/comprovante`, headers: { host: HOST, ...bia } })).statusCode, 401);

    const { participants } = (await call("PATCH", `matriculas/${id}`, { status: "enrolled" })).json();
    const person = participants.find((item) => item.id === id);
    assert.equal(person.status, "enrolled");
    assert.ok(person.receipt_at);
    assert.equal((await send(bia)).json().error, "MATRICULA_JA_CONFIRMADA");
  });

  test("matrícula confirmada: avisa o aluno quando ele passa a matriculado, e a falha do envio aparece no painel", async () => {
    const { course } = (await call("POST", "cursos", COURSE)).json();
    await call("PUT", `cursos/${course.id}/inscricao`, { ...SIGNUP, signup_note: "Notebook" });
    const names = ["Ana Souza; ana@exemplo.com", "Bia Reis"];
    const [ana, bia] = (await call("POST", `cursos/${course.id}/alunos`, { names, status: "pending" })).json().participants;
    const change = async (person, status) => (await call("PATCH", `matriculas/${person.id}`, { status })).json();

    assert.equal((await change(ana, "enrolled")).notice, "sent");
    const [message] = mailer.sent;
    assert.deepEqual([message.to, message.subject], ["ana@exemplo.com", `Matrícula confirmada: ${COURSE.name}`]);
    for (const text of ["Data: 8 de janeiro de 2027, das 8h às 17h", "Local: Rua Um, 10", "O que levar: Notebook", "https://certificados.borgonove.com/entrar"]) assert.ok(message.text.includes(text), text);

    // The same status again, finishing and going back, and who has no e-mail: nothing to send.
    for (const status of ["enrolled", "finished", "enrolled", "canceled"]) assert.equal((await change(ana, status)).notice, null);
    assert.equal((await change(bia, "enrolled")).notice, null);
    assert.equal(mailer.sent.length, 1);

    mailer.failure = new Error("recusado");
    const failed = await change(ana, "enrolled");
    assert.deepEqual([failed.ok, failed.notice, failed.participants.find((person) => person.id === ana.id).status], [true, "failed", "enrolled"]);

    // After the last day there is no place to confirm.
    mailer.failure = null;
    const { participants } = await courseWith(["Caio Dias; caio@exemplo.com"], { days: [TWO_DAYS[0]] });
    await change(participants[0], "canceled");
    assert.equal((await change(participants[0], "enrolled")).notice, null);
    assert.equal(mailer.sent.length, 1);
  });

  test("nova data: avisa pré-matriculados e matriculados, no curso de um dia e no de vários", async () => {
    const names = ["Ana Souza; ana@exemplo.com", "Bia Reis; bia@exemplo.com", "Caio Dias"];
    const { course, participants: [ana, bia, caio] } = await courseWith(names);
    await call("PUT", `cursos/${course.id}/inscricao`, { ...SIGNUP, signup_note: "Notebook" });
    const save = async (days) => assert.equal((await call("PUT", `cursos/${course.id}`, { ...COURSE, days })).statusCode, 200);
    const tell = async (person, previous) => (await call("POST", `matriculas/${person.id}/nova-data`, { previous })).json();

    assert.equal((await tell(ana, COURSE.days)).error, "DATA_SEM_MUDANCA");
    const saturday = { date: "2027-01-09", start: "08:00", end: "17:00" };
    await save([saturday]);
    // Saving sends nothing: it is up to the admin.
    assert.equal(mailer.sent.length, 0);
    assert.deepEqual(await tell(ana, COURSE.days), { ok: true });
    const [single] = mailer.sent;
    assert.deepEqual([single.to, single.subject], ["ana@exemplo.com", `Nova data: ${COURSE.name}`]);
    for (const text of ["Como ficou:\nsábado, 9 de janeiro de 2027, das 8h às 17h\n", "Não vale mais:\nsexta-feira, 8 de janeiro de 2027, das 8h às 17h\n", "Local: Rua Um, 10"]) assert.ok(single.text.includes(text), text);

    const before = [saturday, { ...saturday, date: "2027-01-16" }, { ...saturday, date: "2027-01-23" }];
    await save([saturday, { ...saturday, date: "2027-01-16", start: "09:00" }, { ...saturday, date: "2027-01-30" }]);
    await call("PATCH", `matriculas/${bia.id}`, { status: "pending" });
    assert.deepEqual(await tell(bia, before), { ok: true });
    const several = mailer.sent.at(-1);
    assert.equal(several.subject, `Novas datas: ${COURSE.name}`);
    assert.ok(several.text.includes("Como ficou:\nsábado, 9 de janeiro de 2027, das 8h às 17h\nsábado, 16 de janeiro de 2027, das 9h às 17h (novo horário)\nsábado, 30 de janeiro de 2027, das 8h às 17h (nova data)\n"));
    assert.ok(several.text.includes("Não vale mais:\nsábado, 16 de janeiro de 2027, das 8h às 17h\nsábado, 23 de janeiro de 2027, das 8h às 17h\n"));

    assert.equal((await tell(caio, before)).error, "SEM_EMAIL");
    for (const previous of [undefined, [], [{ date: "2027-02-30" }], [{ date: "2027-01-08", start: "8h" }]]) assert.equal((await tell(ana, previous)).error, "DATA_INVALIDA");
    mailer.failure = new Error("recusado");
    assert.equal((await tell(ana, before)).error, "ERRO_ENVIO");
    mailer.failure = null;
    await call("PATCH", `matriculas/${ana.id}`, { status: "canceled" });
    assert.equal((await tell(ana, before)).error, "FORA_DO_CURSO");
    await save([TWO_DAYS[0]]);
    assert.equal((await tell(bia, before)).error, "CURSO_ENCERRADO");
    assert.equal((await call("GET", `cursos/${course.id}`)).json().over, true);
  });

  test("o que mudou nos dias: data, só horário, dia a mais, dia a menos, e nada", () => {
    const [first, second] = TWO_DAYS;
    assert.equal(scheduleChange(TWO_DAYS, TWO_DAYS), null);
    // An older course getting its times.
    assert.equal(scheduleChange([{ date: first.date, start: null, end: null }], [first]), null);
    assert.equal(scheduleChange([first], [second]).kind, "date");
    assert.deepEqual(scheduleChange([first], [{ ...first, start: "19:00" }]), { kind: "time", old: [first], days: [{ ...first, start: "19:00", changed: "time" }] });
    assert.deepEqual(scheduleChange([first], TWO_DAYS), { kind: "date", old: [], days: [{ ...first, changed: null }, { ...second, changed: "date" }] });
    assert.deepEqual(scheduleChange(TWO_DAYS, [first]), { kind: "date", old: [second], days: [{ ...first, changed: null }] });
  });

  test("curso livre: só nome e resumo, inscrição sem data e acesso na hora, sem chamada nem certificado", async () => {
    assert.equal((await call("POST", "cursos", { self_paced: true, name: " " })).json().field, "name");
    const { course, days, started } = (await call("POST", "cursos", { self_paced: true, name: "Python livre", content: "Do zero." })).json();
    assert.deepEqual([course.self_paced, course.event_date, course.end_date, days, started], [1, null, null, [], false]);
    assert.equal((await app.inject(`/api/inscricao/${course.id}`)).json().error, "INSCRICAO_FECHADA");
    assert.equal((await call("PUT", `cursos/${course.id}/inscricao`, { signup_open: true })).json().course.signup_open, 1);
    const page = (await app.inject(`/api/inscricao/${course.id}`)).json().course;
    assert.deepEqual([page.name, page.content, page.selfPaced, page.days], ["Python livre", "Do zero.", true, []]);
    // It stays out of the home page, which is for courses with a date.
    assert.deepEqual((await app.inject("/api/cursos")).json().courses, []);

    const section = await addSection(course.id);
    const file = (await upload(section, "aula.pdf", "%PDF-1")).json().sections[0].items[0];
    const ana = await signUp(course.id, "Ana Souza", "ana@exemplo.com", { accepted: true, news: false });
    const area = (await student("GET", "", undefined, ana)).json();
    assert.deepEqual([area.approved, area.news, area.courses[0].status, area.courses[0].selfPaced, area.courses[0].hasContent], [true, false, "enrolled", true, true]);
    assert.equal((await student("GET", `/materiais/${file.id}`, undefined, ana)).statusCode, 200);

    for (const [method, path, body] of [["PUT", "chamada", { date: "2027-01-08", present: [] }], ["POST", "finalizar"], ["POST", "emitir"], ["GET", "previa.pdf"], ["PUT", "assinatura", { png: PNG }], ["POST", "email-teste", { email: "a@exemplo.com" }]]) {
      assert.equal((await call(method, `cursos/${course.id}/${path}`, body)).json().error, "CURSO_LIVRE", path);
    }
    // Saving never changes the kind of the course.
    assert.equal((await call("PUT", `cursos/${course.id}`, { ...COURSE, name: "Python" })).json().course.self_paced, 1);
    const { course: dated } = await courseWith(["Bia Reis"]);
    assert.equal((await call("PUT", `cursos/${dated.id}`, { self_paced: true, name: "Outro" })).statusCode, 400);
  });

  test("conteúdo: vários textos por seção, só para quem está matriculado ou finalizado", async () => {
    const { course, participants } = await courseWith(["Ana Souza; ana@exemplo.com"]);
    const section = await addSection(course.id);
    const add = (body, headers) => call("POST", `secoes/${section}/textos`, body, headers);
    const text = "## Aula 1\n\nTexto com **negrito**.";
    assert.equal((await add({ title: "Texto", text }, { cookie: "" })).statusCode, 401);
    assert.equal((await add({ title: "Texto", text: " " })).json().field, "text");
    assert.equal((await add({ title: "", text })).json().field, "title");
    assert.equal((await add({ title: "Texto", text: "a".repeat(200_001) })).json().error, "TEXTO_LONGO");
    const { itemId: first } = (await add({ title: "Boas-vindas", text: "é".repeat(200_000) })).json();
    const { itemId: second, sections } = (await add({ title: "Método", text: "Outro texto." })).json();
    assert.deepEqual(sections[0].items.map((item) => [item.id, item.title, item.is_text]), [[first, "Boas-vindas", 1], [second, "Método", 1]]);
    assert.equal((await call("PATCH", `materiais/${first}`, { title: "Início", text })).json().sections[0].items[0].title, "Início");
    assert.equal((await call("GET", `materiais/${first}/texto`)).json().text, text);
    // Not on the panel's lists nor on the public page.
    await call("PUT", `cursos/${course.id}/inscricao`, SIGNUP);
    for (const response of [await call("GET", "cursos"), await call("GET", `cursos/${course.id}/conteudo`), await app.inject(`/api/inscricao/${course.id}`)]) assert.ok(!response.body.includes("negrito"));

    const cookie = await createPassword("ana@exemplo.com");
    const read = (headers = { cookie }, id = first) => student("GET", `/textos/${id}`, undefined, headers);
    const list = (id = course.id, headers = { cookie }) => student("GET", `/cursos/${id}/conteudo`, undefined, headers);
    assert.deepEqual([(await read()).json().title, (await read()).json().text], ["Início", text]);
    assert.deepEqual((await list()).json().sections[0].items.map((item) => [item.title, item.isText]), [["Início", true], ["Método", true]]);
    assert.deepEqual([(await read({})).statusCode, (await read({}, 9999)).statusCode, (await list(course.id, {})).statusCode], [401, 401, 401]);
    const { course: other } = (await call("POST", "cursos", COURSE)).json();
    const { itemId: foreign } = (await call("POST", `secoes/${await addSection(other.id)}/textos`, { title: "Outro", text: "Outro" })).json();
    assert.deepEqual([(await list(other.id)).statusCode, (await read({ cookie }, foreign)).statusCode], [404, 404]);
    for (const [status, code] of [["pending", 404], ["canceled", 404], ["finished", 200]]) {
      await call("PATCH", `matriculas/${participants[0].id}`, { status });
      assert.deepEqual([(await read()).statusCode, (await list()).statusCode], [code, code]);
      assert.equal((await student("GET", "", undefined, { cookie })).json().courses[0].hasContent, code === 200);
    }
  });

  test("conteúdo: ordem, troca de seção, e o oculto não abre para o aluno", async () => {
    const { course } = await courseWith(["Ana Souza; ana@exemplo.com"]);
    const one = await addSection(course.id, "Aula 1");
    const two = await addSection(course.id, "Aula 2");
    const empty = await addSection(course.id, "Vazia");
    const { itemId: text } = (await call("POST", `secoes/${one}/textos`, { title: "Texto", text: "Olá" })).json();
    await call("POST", `secoes/${one}/links`, { title: "Vídeo", url: "https://exemplo.com/" });
    const file = (await upload(one, "aula.pdf", "%PDF-1")).json().sections[0].items[2].id;
    const shape = (response) => response.json().sections.map((section) => [section.title, section.items.map((item) => item.title)]);

    assert.deepEqual(shape(await call("POST", `materiais/${file}/mover`, { direction: "up" }))[0], ["Aula 1", ["Texto", "Slides", "Vídeo"]]);
    // At the ends nothing changes.
    assert.deepEqual(shape(await call("POST", `materiais/${text}/mover`, { direction: "up" }))[0], ["Aula 1", ["Texto", "Slides", "Vídeo"]]);
    assert.equal((await call("POST", `materiais/${text}/mover`, { direction: "x" })).statusCode, 400);
    assert.deepEqual(shape(await call("PATCH", `materiais/${file}`, { sectionId: two })), [["Aula 1", ["Texto", "Vídeo"]], ["Aula 2", ["Slides"]], ["Vazia", []]]);
    assert.deepEqual(shape(await call("POST", `secoes/${two}/mover`, { direction: "up" })).map(([title]) => title), ["Aula 2", "Aula 1", "Vazia"]);
    const { course: other } = (await call("POST", "cursos", COURSE)).json();
    assert.equal((await call("PATCH", `materiais/${file}`, { sectionId: await addSection(other.id) })).json().error, "SECAO_NAO_ENCONTRADA");

    const cookie = await createPassword("ana@exemplo.com");
    const seen = async () => shape(await student("GET", `/cursos/${course.id}/conteudo`, undefined, { cookie }));
    const codes = async () => [(await student("GET", `/textos/${text}`, undefined, { cookie })).statusCode, (await student("GET", `/materiais/${file}`, undefined, { cookie })).statusCode];
    assert.deepEqual(await seen(), [["Aula 2", ["Slides"]], ["Aula 1", ["Texto", "Vídeo"]]]);
    assert.deepEqual(await codes(), [200, 200]);
    await call("PATCH", `materiais/${text}`, { hidden: true });
    await call("PATCH", `secoes/${two}`, { hidden: true });
    assert.deepEqual(await seen(), [["Aula 1", ["Vídeo"]]]);
    assert.deepEqual(await codes(), [404, 404]);
    // Renaming keeps it hidden.
    assert.equal((await call("PATCH", `secoes/${two}`, { title: "Aula dois" })).json().sections[0].hidden, 1);

    assert.deepEqual(shape(await call("DELETE", `secoes/${one}`)), [["Aula dois", ["Slides"]], ["Vazia", []]]);
    assert.equal((await call("GET", `materiais/${text}/texto`)).statusCode, 404);
    assert.equal((await student("GET", "", undefined, { cookie })).json().courses[0].hasContent, false);
    assert.equal((await call("DELETE", `secoes/${empty}`)).statusCode, 200);
    assert.deepEqual((await call("GET", `cursos/${course.id}`)).json().content, { sections: 1, items: 1, visible: 0 });
  });

  test("vídeo: o endereço do YouTube vira o player, e outros endereços continuam como link", () => {
    const player = "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?rel=0";
    for (const url of ["https://www.youtube.com/watch?v=dQw4w9WgXcQ&list=PL1", "https://youtu.be/dQw4w9WgXcQ?si=abc", "https://m.youtube.com/shorts/dQw4w9WgXcQ", "https://youtube.com/live/dQw4w9WgXcQ", "https://www.youtube.com/embed/dQw4w9WgXcQ"]) {
      assert.equal(youtubeEmbedUrl(url), player);
    }
    assert.equal(youtubeEmbedUrl("https://youtu.be/dQw4w9WgXcQ?t=1m30s"), `${player}&start=90`);
    assert.equal(youtubeEmbedUrl("https://youtu.be/dQw4w9WgXcQ?t=75"), `${player}&start=75`);
    for (const url of ["https://exemplo.com/watch?v=dQw4w9WgXcQ", "https://www.youtube.com/playlist?list=PL1", "https://youtu.be/curto", "https://youtube.com.exemplo.com/watch?v=dQw4w9WgXcQ", "", null]) assert.equal(youtubeEmbedUrl(url), null);
  });

  test("conteúdo: o aluno marca o que concluiu, e o painel vê o andamento", async () => {
    const { course } = await courseWith(["Ana Souza; ana@exemplo.com", "Bruno Lima; bruno@exemplo.com"]);
    const section = await addSection(course.id);
    await call("POST", `secoes/${section}/links`, { title: "Vídeo", url: "https://youtu.be/dQw4w9WgXcQ", description: "Assista antes.\r\nLeve dúvidas." });
    const [video, file] = (await upload(section, "aula.pdf", "%PDF-1")).json().sections[0].items;
    assert.equal(video.description, "Assista antes.\nLeve dúvidas.");
    assert.equal((await call("PATCH", `materiais/${video.id}`, { description: "a".repeat(1001) })).json().field, "description");
    const cookie = await createPassword("ana@exemplo.com");
    const mark = (id, done, headers = { cookie, origin: `https://${HOST}` }) => student("PUT", `/materiais/${id}/concluido`, { done }, headers);
    const seen = async () => (await student("GET", `/cursos/${course.id}/conteudo`, undefined, { cookie })).json().sections[0].items.map((item) => item.done);
    const progress = async () => (await student("GET", "", undefined, { cookie })).json().courses[0].progress;
    assert.deepEqual([await seen(), await progress()], [[false, false], { done: 0, total: 2 }]);
    assert.deepEqual([(await mark(video.id, true)).statusCode, (await mark(video.id, true)).statusCode, (await mark(9999, true)).statusCode], [200, 200, 404]);
    assert.equal((await mark(video.id, true, { origin: `https://${HOST}` })).statusCode, 401);
    assert.equal((await mark(video.id, true, { cookie, origin: "https://exemplo.com" })).statusCode, 403);
    assert.deepEqual([await seen(), await progress()], [[true, false], { done: 1, total: 2 }]);
    const panel = async () => (await call("GET", `cursos/${course.id}`)).json().participants.map((person) => person.items_done);
    assert.deepEqual(await panel(), [1, 0]);
    // What is hidden leaves the count.
    await call("PATCH", `materiais/${video.id}`, { hidden: true });
    assert.deepEqual([await panel(), await progress()], [[0, 0], { done: 0, total: 1 }]);
    assert.equal((await mark(video.id, false)).statusCode, 404);
    await mark(file.id, true);
    await mark(file.id, false);
    assert.deepEqual(await seen(), [false]);

    // The page of the item shows the PDF in a frame; nothing else can be framed.
    const pdf = await student("GET", `/materiais/${file.id}`, undefined, { cookie });
    assert.equal(pdf.headers["x-frame-options"], "SAMEORIGIN");
    assert.match(pdf.headers["content-security-policy"], /frame-ancestors 'self'/);
    const other = await student("GET", "", undefined, { cookie });
    assert.equal(other.headers["x-frame-options"], "DENY");
    assert.match(other.headers["content-security-policy"], /frame-ancestors 'none'/);
  });

  test("imagens nos textos: só o painel envia, só o que é imagem, com endereço que não dá para adivinhar", async () => {
    const send = (content, headers) => call("POST", "imagens", content, { "content-type": "application/octet-stream", ...headers });
    const png = Buffer.from(PNG, "base64");
    assert.equal((await send(png, { cookie: "" })).statusCode, 401);
    assert.equal((await send(png, { "x-csrf-token": "x" })).statusCode, 403);
    for (const content of ["<svg onload=alert(1)>", "%PDF-1"]) assert.equal((await send(Buffer.from(content))).json().error, "IMAGEM_INVALIDA");
    assert.equal((await send(Buffer.alloc(5 * 1024 * 1024 + 1))).statusCode, 413);
    const response = await send(png);
    assert.equal(response.statusCode, 201);
    const { url } = response.json();
    assert.match(url, /^\/api\/imagens\/[0-9a-f]{32}$/);

    const image = await app.inject(url);
    assert.deepEqual([image.statusCode, image.headers["content-type"], image.rawPayload.equals(png)], [200, "image/png", true]);
    for (const id of ["1", "0".repeat(32)]) assert.equal((await app.inject(`/api/imagens/${id}`)).statusCode, 404);
  });

  test("clonar curso: leva os dados e o conteúdo, sem alunos, e mudar um não muda o outro", async () => {
    const { course } = await courseWith(["Ana Souza"], { days: TWO_DAYS });
    await call("PUT", `cursos/${course.id}/inscricao`, SIGNUP);
    const section = await addSection(course.id);
    const { itemId: text } = (await call("POST", `secoes/${section}/textos`, { title: "Texto", text: "Olá" })).json();
    await upload(section, "aula.pdf", "%PDF-1");
    await call("PATCH", `materiais/${text}`, { hidden: true });
    const clone = (body, headers) => call("POST", `cursos/${course.id}/clonar`, body, headers);
    assert.equal((await clone({ name: "Turma 2", date: "2027-03-05" }, { cookie: "" })).statusCode, 401);
    assert.equal((await clone({ name: " ", date: "2027-03-05" })).json().error, "CAMPO_OBRIGATORIO");
    assert.equal((await clone({ name: "Turma 2" })).json().error, "DATA_INVALIDA");
    const response = await clone({ name: "Turma 2", date: "2027-02-28" });
    assert.equal(response.statusCode, 201);
    const copy = response.json();
    assert.notEqual(copy.course.id, course.id);
    assert.deepEqual([copy.course.name, copy.course.event_date, copy.course.address, copy.course.signup_open, copy.course.hidden], ["Turma 2", "2027-02-28", SIGNUP.address, 0, 1]);
    assert.deepEqual(copy.days, [{ ...TWO_DAYS[0], date: "2027-02-28" }, { ...TWO_DAYS[1], date: "2027-03-01" }]);
    assert.deepEqual([copy.participants, copy.content], [[], { sections: 1, items: 2, visible: 1 }]);
    const { items } = (await call("GET", `cursos/${copy.course.id}/conteudo`)).json().sections[0];
    assert.deepEqual(items.map((item) => [item.title, item.hidden, item.uses]), [["Texto", 1, 1], ["Slides", 0, 1]]);
    await call("PATCH", `materiais/${items[0].id}`, { text: "Mudou" });
    assert.equal((await call("GET", `materiais/${text}/texto`)).json().text, "Olá");
    await call("DELETE", `cursos/${course.id}`, { name: course.name });
    assert.equal((await call("GET", `materiais/${items[1].id}`)).body, "%PDF-1");

    const { course: free } = (await call("POST", "cursos", { self_paced: true, name: "Livre" })).json();
    assert.deepEqual((await call("POST", `cursos/${free.id}/clonar`, { name: "Livre 2" })).json().days, []);
  });

  test("vincular material: o mesmo item em vários cursos, que continua nos outros quando um deles é excluído", async () => {
    const { course: one } = await courseWith(["Ana Souza"]);
    const { course: two } = await courseWith(["Bruno Lima; bruno@exemplo.com"], { name: "Curso 2" });
    const { course: three } = (await call("POST", "cursos", { ...COURSE, name: "Curso 3" })).json();
    const section = await addSection(one.id);
    const { itemId: text } = (await call("POST", `secoes/${section}/textos`, { title: "Texto", text: "Olá" })).json();
    const file = (await upload(section, "aula.pdf", "%PDF-1")).json().sections[0].items[1].id;
    const [inTwo, inThree] = [await addSection(two.id), await addSection(three.id)];
    const library = async (id) => (await call("GET", `cursos/${id}/biblioteca`)).json().materials.map((item) => [item.title, item.course]);
    const link = (target, materials) => call("POST", `secoes/${target}/vinculos`, { materials });
    assert.equal((await call("GET", `cursos/${two.id}/biblioteca`, undefined, { cookie: "" })).statusCode, 401);
    assert.deepEqual([await library(one.id), await library(two.id)], [[], [["Texto", COURSE.name], ["Slides", COURSE.name]]]);
    assert.equal((await link(inTwo, [])).statusCode, 400);
    const { items } = (await link(inTwo, [text, file, file])).json().sections[0];
    assert.deepEqual(items.map((item) => [item.title, item.uses]), [["Texto", 2], ["Slides", 2]]);
    // Once per course, and never the link itself.
    assert.equal((await link(inTwo, [text])).statusCode, 404);
    assert.equal((await link(inThree, [items[0].id])).statusCode, 404);
    await link(inThree, [text]);
    assert.deepEqual([await library(two.id), await library(three.id)], [[], [["Slides", COURSE.name]]]);

    // Changing it in one course changes it in all; hiding, only there.
    await call("PATCH", `materiais/${items[0].id}`, { title: "Novo", text: "Mudou", hidden: true });
    assert.equal((await call("GET", `materiais/${text}/texto`)).json().text, "Mudou");
    const first = (await call("GET", `cursos/${one.id}/conteudo`)).json().sections[0].items[0];
    assert.deepEqual([first.title, first.hidden, first.uses], ["Novo", 0, 3]);

    const cookie = await createPassword("bruno@exemplo.com");
    const open = async (id) => (await student("GET", `/materiais/${id}`, undefined, { cookie })).statusCode;
    assert.deepEqual([await open(items[1].id), await open(file)], [200, 404]);

    await call("DELETE", `cursos/${one.id}`, { name: one.name });
    assert.equal((await call("GET", `materiais/${items[1].id}`)).body, "%PDF-1");
    assert.deepEqual((await call("GET", `cursos/${three.id}/conteudo`)).json().sections[0].items.map((item) => [item.title, item.uses]), [["Novo", 2]]);
    await call("DELETE", `secoes/${inTwo}`);
    const [last] = (await call("GET", `cursos/${three.id}/conteudo`)).json().sections[0].items;
    assert.equal(last.uses, 1);
    assert.equal((await call("GET", `materiais/${last.id}/texto`)).json().text, "Mudou");
  });

  test("curso livre: autorização e novidades na inscrição, valendo só depois do código e sem trocar a resposta anterior", async () => {
    const { course } = (await call("POST", "cursos", { self_paced: true, name: "Python livre" })).json();
    await call("PUT", `cursos/${course.id}/inscricao`, { signup_open: true });
    const ask = (answers) => student("POST", "/cadastro/novo", { name: "Ana Souza", email: "ana@exemplo.com", courseId: course.id, ...answers });
    assert.deepEqual([(await ask({ news: true })).json().error, (await ask({ accepted: true })).json().error], ["ACEITE_OBRIGATORIO", "NOVIDADES_OBRIGATORIO"]);
    assert.equal(mailer.sent.length, 0);

    // Anyone can type the address of another person: without the code nothing is recorded.
    assert.equal((await ask({ accepted: true, news: true })).statusCode, 200);
    const recorded = async () => (await call("GET", "alunos")).json().students[0].news;
    assert.equal(await recorded(), false);
    const ana = await signUp(course.id, "Ana Souza", "ana@exemplo.com", { accepted: true, news: true });
    assert.equal(await recorded(), true);
    const area = (await student("GET", "", undefined, ana)).json();
    assert.deepEqual([area.complete, area.news, Boolean(area.student.accepted_at)], [false, true, true]);

    // Cancels without phone and CPF, and signing up again does not undo it.
    assert.equal((await student("PUT", "/novidades", { news: false })).statusCode, 401);
    assert.equal((await student("PUT", "/novidades", {}, ana)).json().error, "NOVIDADES_OBRIGATORIO");
    assert.equal((await student("PUT", "/novidades", { news: false }, ana)).statusCode, 200);
    assert.equal(await recorded(), false);
    await signUp(course.id, "Ana Souza", "ana@exemplo.com", { accepted: true, news: true });
    assert.equal(await recorded(), false);
  });

  test("novidades: no curso com data, respondida uma vez, com a autorização dos dados, e alterada em Meus dados", async () => {
    const { course } = (await call("POST", "cursos", { ...COURSE, days: NEXT_DAYS })).json();
    await call("PUT", `cursos/${course.id}/inscricao`, SIGNUP);
    const accepting = async () => (await call("GET", "alunos")).json().students.filter((item) => item.news).map((item) => item.email);
    // Neither the sign-up of the course nor the password asks.
    const ana = await signUp(course.id, "Ana Souza", "ana@exemplo.com");
    const bia = await signUp(course.id, "Bia Reis", "bia@exemplo.com");
    const save = (data, headers) => student("PUT", "/cadastro", { ...PROFILE, ...data }, headers);
    const missing = (await save({ name: "Ana Souza", accepted: true }, ana)).json();
    assert.deepEqual([missing.error, missing.field], ["NOVIDADES_OBRIGATORIO", "news"]);
    assert.equal((await student("GET", "", undefined, ana)).json().news, null);
    assert.equal((await save({ name: "Ana Souza", accepted: true, news: true }, ana)).json().ok, true);
    assert.equal((await save({ name: "Bia Reis", accepted: true, news: false }, bia)).json().ok, true);
    assert.deepEqual(await accepting(), ["ana@exemplo.com"]);

    // Saving other data keeps the answer; Meus dados changes it.
    assert.equal((await save({ name: "Ana Souza" }, ana)).json().ok, true);
    assert.deepEqual(await accepting(), ["ana@exemplo.com"]);
    await save({ name: "Ana Souza", news: false }, ana);
    await save({ name: "Bia Reis", news: true }, bia);
    assert.deepEqual(await accepting(), ["bia@exemplo.com"]);

    // The admin records an authorization given in person; saving other data keeps the choice.
    const anaId = (await call("GET", "alunos")).json().students.find((item) => item.email === "ana@exemplo.com").id;
    const record = { ...PROFILE, name: "Ana Souza", email: "ana@exemplo.com" };
    for (const news of [true, undefined]) {
      await call("PUT", `alunos/${anaId}`, { ...record, news });
      assert.equal((await call("GET", `alunos/${anaId}`)).json().student.news, true);
    }
  });

  const NEXT_DAYS = [{ date: "2027-02-01", start: "18:00", end: "22:00" }, { date: "2027-02-02", start: "18:00", end: "21:30" }];

  test("página inicial: mostra os próximos cursos preenchidos e não ocultos", async () => {
    const { course } = await courseWith(["Ana Souza"]);
    const { course: next } = (await call("POST", "cursos", { ...COURSE, name: "Outro curso", days: NEXT_DAYS })).json();
    const home = async () => (await app.inject("/api/cursos")).json().courses;
    assert.deepEqual(await home(), []);
    // The days already tell the times: the text about them may be empty.
    await call("PUT", `cursos/${next.id}/inscricao`, { ...SIGNUP, schedule: "" });
    await call("PUT", `cursos/${course.id}/inscricao`, { ...SIGNUP, signup_open: false });
    assert.deepEqual((await home()).map((item) => [item.name, item.open]), [[COURSE.name, false], ["Outro curso", true]]);
    const [, shown] = await home();
    assert.deepEqual([shown.date, shown.endDate, shown.days], ["2027-02-01", "2027-02-02", NEXT_DAYS]);
    assert.ok(!JSON.stringify(await home()).includes("Ana"));
    assert.equal((await app.inject("/api/cursos")).headers["access-control-allow-origin"], "*");

    const hide = (hidden, headers) => call("PUT", `cursos/${next.id}/visibilidade`, { hidden }, headers);
    assert.equal((await hide(true, { cookie: "" })).statusCode, 401);
    assert.equal((await hide(true)).json().course.hidden, 1);
    // Saving the sign-up again keeps it hidden, and the sign-up page still opens.
    await call("PUT", `cursos/${next.id}/inscricao`, SIGNUP);
    assert.deepEqual((await home()).map((item) => item.id), [course.id]);
    assert.equal((await app.inject(`/api/inscricao/${next.id}`)).statusCode, 200);
    await hide(false);
    assert.equal((await call("GET", `cursos/${course.id}`)).json().started, false);
    const past = { ...COURSE, days: [{ date: "2027-01-07", start: "08:00", end: "12:00" }] };
    assert.equal((await call("POST", "cursos", past)).json().started, true);
    clock += 24 * 60 * 60 * 1000;
    assert.deepEqual((await home()).map((item) => item.id), [next.id]);
  });

  test("chamada: só matriculados, um registro por dia, e finaliza quem foi a todas as aulas", async () => {
    const { course, participants } = await courseWith(["Ana Souza", "Bruno Lima", "Carla Dias", "Davi Reis"], { days: [...TWO_DAYS].reverse() });
    const [ana, bruno, carla, davi] = participants.map((person) => person.id);
    await call("PATCH", `matriculas/${carla}`, { status: "pending" });
    await call("PATCH", `matriculas/${davi}`, { status: "canceled" });
    assert.equal((await call("PATCH", `matriculas/${davi}`, { status: "outra" })).json().error, "SITUACAO_INVALIDA");
    assert.equal((await call("POST", `cursos/${course.id}/finalizar`)).json().error, "CHAMADA_INCOMPLETA");

    const roll = (date, present) => call("PUT", `cursos/${course.id}/chamada`, { date, present });
    assert.equal((await roll("2027-01-09", [ana])).json().error, "DATA_CHAMADA_INVALIDA");
    assert.equal((await roll("2027-01-06", [ana])).json().error, "DIA_FORA_DO_CURSO");
    await roll("2027-01-07", [ana]);
    assert.deepEqual((await roll("2027-01-07", [ana, bruno, carla])).json().classes, [{ date: "2027-01-07", present: [ana, bruno] }]);
    // One day is still missing.
    assert.equal((await call("POST", `cursos/${course.id}/finalizar`)).json().error, "CHAMADA_INCOMPLETA");
    await roll("2027-01-08", [ana]);
    const statuses = (await call("POST", `cursos/${course.id}/finalizar`)).json().participants.map((person) => person.status);
    assert.deepEqual(statuses, ["finished", "enrolled", "pending", "canceled"]);
    const after = (await call("DELETE", `cursos/${course.id}/chamada/2027-01-08`)).json();
    assert.deepEqual(after.classes.map((day) => day.date), ["2027-01-07"]);

    // A day with a roll call cannot leave the course.
    assert.equal((await call("PUT", `cursos/${course.id}`, COURSE)).json().error, "DIA_COM_CHAMADA");
    assert.deepEqual((await call("PUT", `cursos/${course.id}`, { ...COURSE, days: TWO_DAYS.slice(0, 1) })).json().days, TWO_DAYS.slice(0, 1));
  });

  test("curso de vários dias: data do primeiro ao último, e o certificado só depois do último", async () => {
    const { course, participants } = await courseWith(["Ana Souza"], { days: [...TWO_DAYS].reverse() });
    assert.deepEqual([course.event_date, course.end_date], ["2027-01-07", "2027-01-08"]);
    const today = clock;
    clock -= 24 * 60 * 60 * 1000;
    await call("PATCH", `matriculas/${participants[0].id}`, { status: "finished" });
    assert.equal((await call("POST", `cursos/${course.id}/emitir`)).json().error, "CURSO_NAO_REALIZADO");
    clock = today;
    const { code } = (await call("POST", `cursos/${course.id}/emitir`)).json().participants[0];
    const shown = (await app.inject(`/api/certificados/${code}`)).json();
    assert.deepEqual([shown.date, shown.endDate], ["2027-01-07", "2027-01-08"]);
  });

  test("materiais: links só da web e arquivos dos tipos aceitos, por curso", async () => {
    const { course } = await courseWith(["Ana Souza"]);
    const section = await addSection(course.id);
    const link = (url) => call("POST", `secoes/${section}/links`, { title: "Vídeo", url });
    for (const url of ["javascript:alert(1)", "exemplo", ""]) assert.equal((await link(url)).json().error, "LINK_INVALIDO");
    assert.equal((await link("https://exemplo.com/v?a=1")).json().sections[0].items[0].url, "https://exemplo.com/v?a=1");

    assert.equal((await upload(section, "pagina.html", "<b>")).json().error, "TIPO_DE_ARQUIVO");
    assert.equal((await upload(section, "aula.pdf", "%PDF-1", { cookie: "" })).statusCode, 401);
    assert.equal((await upload(section, "aula.pdf", Buffer.alloc(25 * 1024 * 1024 + 1))).statusCode, 413);
    assert.equal((await upload(section, "vazio.pdf", "")).json().error, "ARQUIVO_VAZIO");
    const materials = (await upload(section, "Aula 1 – introdução.pdf", "%PDF-1")).json().sections[0].items;
    assert.deepEqual([materials[1].title, materials[1].file_size], ["Slides", 6]);
    const file = await call("GET", `materiais/${materials[1].id}`);
    assert.equal(file.body, "%PDF-1");
    assert.equal(file.headers["content-type"], "application/pdf");
    assert.match(file.headers["content-disposition"], /^inline; filename="Aula 1  introducao.pdf"; filename\*=UTF-8''Aula%201/);
    assert.equal((await call("GET", `materiais/${materials[0].id}`)).statusCode, 404);
    assert.equal((await call("DELETE", `materiais/${materials[1].id}`)).json().sections[0].items.length, 1);
  });

  test("o aluno vê a própria frequência e só abre materiais de curso em que está matriculado", async () => {
    const { course, participants } = await courseWith(["Ana Souza; ana@exemplo.com", "Bruno Lima; bruno@exemplo.com"], { days: [...TWO_DAYS, { date: "2027-01-09", start: "08:00", end: "12:00" }] });
    const ana = participants.find((person) => person.name === "Ana Souza");
    const bruno = participants.find((person) => person.name === "Bruno Lima");
    await call("PUT", `cursos/${course.id}/chamada`, { date: "2027-01-07", present: [ana.id, bruno.id] });
    await call("PUT", `cursos/${course.id}/chamada`, { date: "2027-01-08", present: [bruno.id] });
    const section = await addSection(course.id);
    await call("POST", `secoes/${section}/links`, { title: "Vídeo", url: "https://exemplo.com/" });
    const file = (await upload(section, "aula.pdf", "%PDF-1")).json().sections[0].items[1];
    const { course: other } = (await call("POST", "cursos", { ...COURSE, name: "Outro curso" })).json();
    const otherFile = (await upload(await addSection(other.id), "aula.pdf", "%PDF-2")).json().sections[0].items[0];

    const cookie = await createPassword("ana@exemplo.com");
    const area = async () => (await student("GET", "", undefined, { cookie })).json().courses[0];
    const open = async (id, headers = { cookie }) => (await student("GET", `/materiais/${id}`, undefined, headers)).statusCode;
    const shown = await area();
    assert.deepEqual(shown.days, [
      { date: "2027-01-07", start: "18:00", end: "22:00", present: true },
      { date: "2027-01-08", start: "08:00", end: "17:00", present: false },
      { date: "2027-01-09", start: "08:00", end: "12:00", present: null },
    ]);
    const { items } = (await student("GET", `/cursos/${course.id}/conteudo`, undefined, { cookie })).json().sections[0];
    assert.deepEqual(items.map((item) => [item.title, item.url, item.fileName]), [["Vídeo", "https://exemplo.com/", null], ["Slides", null, "aula.pdf"]]);
    assert.deepEqual([await open(file.id), await open(otherFile.id), await open(items[0].id), await open(file.id, {})], [200, 404, 404, 401]);

    for (const [status, code] of [["pending", 404], ["canceled", 404], ["finished", 200]]) {
      await call("PATCH", `matriculas/${ana.id}`, { status });
      assert.equal(await open(file.id), code);
      assert.equal((await area()).hasContent, code === 200);
    }
  });

  test("excluir curso: com alunos pede o nome, apaga tudo dele e mantém os alunos e os outros cursos", async () => {
    const { course, participants } = await courseWith(["Ana Souza; ana@exemplo.com"]);
    const { course: other } = await courseWith(["Ana Souza; ana@exemplo.com"], { name: "Outro curso" });
    await call("PUT", `cursos/${course.id}/chamada`, { date: "2027-01-08", present: [participants[0].id] });
    await call("POST", `secoes/${await addSection(course.id)}/textos`, { title: "Texto", text: "Olá" });
    await addSection(other.id);
    assert.equal((await call("DELETE", `cursos/${course.id}`, undefined, { cookie: "" })).statusCode, 401);
    assert.equal((await call("DELETE", `cursos/${course.id}`, undefined, { "x-csrf-token": "x" })).statusCode, 403);
    for (const body of [undefined, { name: "" }, { name: "Outro curso" }]) assert.equal((await call("DELETE", `cursos/${course.id}`, body)).json().error, "CURSO_COM_ALUNOS");
    assert.equal((await call("GET", `cursos/${course.id}`)).json().participants.length, 1);

    assert.deepEqual((await call("DELETE", `cursos/${course.id}`, { name: ` ${COURSE.name.toUpperCase()} ` })).json(), { ok: true });
    for (const method of ["GET", "DELETE"]) assert.equal((await call(method, `cursos/${course.id}`)).json().error, "CURSO_NAO_ENCONTRADO");
    assert.deepEqual((await call("GET", "alunos")).json().students.map((item) => [item.name, item.courses.map(({ name }) => name)]), [["Ana Souza", ["Outro curso"]]]);
    const kept = (await call("GET", `cursos/${other.id}`)).json();
    assert.deepEqual([kept.participants.length, kept.content.sections], [1, 1]);

    const { course: empty } = (await call("POST", "cursos", COURSE)).json();
    assert.equal((await call("DELETE", `cursos/${empty.id}`)).statusCode, 200);
  });

  test("curso com certificado emitido, mesmo cancelado, não é excluído", async () => {
    const { course, person } = await issueFor("Ana Souza");
    for (const revoked of [false, true]) {
      await call("POST", `matriculas/${person.id}/revogar`, { revoked });
      assert.equal((await call("DELETE", `cursos/${course.id}`, { name: course.name })).json().error, "CURSO_COM_CERTIFICADO");
    }
    assert.equal((await app.inject(`/api/certificados/${person.code}`)).statusCode, 200);
  });

  test("consultas a códigos inexistentes são limitadas", async () => {
    for (let i = 0; i < 10; i += 1) {
      assert.equal((await app.inject("/api/certificados/IEC-2027-AAAAAA")).statusCode, 404);
    }
    assert.equal((await app.inject("/api/certificados/IEC-2027-AAAAAA")).statusCode, 429);
  });
});
