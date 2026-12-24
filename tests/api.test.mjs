import assert from "node:assert/strict";
import { beforeEach, describe, test } from "node:test";
import bcrypt from "bcryptjs";
import { buildCertificatesApp } from "../server/app.js";
import { CODE_PATTERN, createCode, longDate, normalizeCode, normalizeCourse, parseStudentLine } from "../server/rules.js";
import { schemaStatements } from "../server/repository.js";
import { createMemoryAuth, createMemoryCertificates } from "./memoryRepository.mjs";

const HOST = "certificados.borgonove.com";
const PASSWORD = "senha-correta-123";
const HASH = bcrypt.hashSync(PASSWORD, 4);
const PNG = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8/5+hHgAHggJ/PchI7wAAAABJRU5ErkJggg==";
const COURSE = {
  name: "Imersão em Escrita Científica com IA",
  completion_text: "pela conclusão da",
  event_date: "2027-01-08",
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
    for (const [field, value] of [["name", " "], ["event_date", "2027-02-30"], ["hours", 0], ["hours", 1.5], ["code_prefix", "I-C"], ["content", "a".repeat(601)]]) {
      assert.throws(() => normalizeCourse({ ...COURSE, [field]: value }), (error) => error.field === field);
    }
    assert.equal(longDate("2027-01-08"), "8 de janeiro de 2027");
    assert.equal(longDate("2027-03-01"), "1º de março de 2027");
  });

  test("lê nome e e-mail em uma linha", () => {
    for (const line of ["Ana Souza; Ana@Exemplo.com", "Ana Souza, ana@exemplo.com", "Ana Souza <ana@exemplo.com>", "Ana Souza\tana@exemplo.com"]) {
      assert.deepEqual(parseStudentLine(line), { name: "Ana Souza", email: "ana@exemplo.com" });
    }
    assert.deepEqual(parseStudentLine("Ana  Souza"), { name: "Ana Souza", email: null });
    assert.throws(() => parseStudentLine("Ana Souza; ana@exemplo"), (error) => error.code === "EMAIL_INVALIDO");
    assert.throws(() => parseStudentLine("ana@exemplo.com"), (error) => error.field === "name");
  });

  test("o esquema cria só as tabelas dos certificados", () => {
    const statements = schemaStatements();
    assert.equal(statements.length, 4);
    for (const statement of statements) assert.match(statement, /^CREATE TABLE IF NOT EXISTS cert_/);
  });
});

describe("API", () => {
  let app;
  let clock;
  let session;
  let mailer;

  beforeEach(async () => {
    clock = Date.parse("2027-01-08T21:00:00Z");
    const authRepository = createMemoryAuth({ username: "erico", passwordHash: HASH });
    mailer = {
      sent: [],
      async sendMail(message) {
        if (this.failure) throw this.failure;
        this.sent.push(message);
      },
    };
    app = await buildCertificatesApp({
      mailer,
      mail: { from: "contato@borgonove.com", replyTo: "contato@borgonove.com" },
      authRepository,
      repository: createMemoryCertificates(),
      logger: false,
      now: () => clock,
      lookupLimit: { limit: 10, windowMs: 60_000 },
      admin: { loginFailureDelayMs: 0 },
    });
    const login = await app.inject({
      method: "POST",
      url: "/api/admin/login",
      headers: { host: HOST, origin: `https://${HOST}` },
      payload: { username: "erico", password: PASSWORD },
    });
    session = { cookie: login.headers["set-cookie"].split(";")[0], csrf: login.json().csrfToken };
  });

  function call(method, url, payload, headers = {}) {
    return app.inject({
      method,
      url: `/api/admin/certificados/${url}`,
      headers: { host: HOST, origin: `https://${HOST}`, cookie: session.cookie, "x-csrf-token": session.csrf, ...headers },
      payload,
    });
  }

  async function courseWith(names) {
    const { course } = (await call("POST", "cursos", COURSE)).json();
    const { participants } = (await call("POST", `cursos/${course.id}/alunos`, { names })).json();
    return { course, participants };
  }

  async function issueFor(name) {
    const { course, participants } = await courseWith([name]);
    await call("PATCH", `alunos/${participants[0].id}`, { attended: true });
    const issued = (await call("POST", `cursos/${course.id}/emitir`)).json();
    return { course, person: issued.participants[0] };
  }

  test("o painel exige login e token", async () => {
    assert.equal((await call("GET", "cursos", undefined, { cookie: "" })).statusCode, 401);
    assert.equal((await call("POST", "cursos", COURSE, { "x-csrf-token": "x" })).statusCode, 403);
    assert.equal((await call("POST", "cursos", COURSE, { origin: "https://outro.com" })).statusCode, 403);
    assert.deepEqual((await call("GET", "cursos")).json(), { ok: true, courses: [] });
  });

  test("emite só para quem esteve presente e a consulta mostra só os dados do certificado", async () => {
    const { course, participants } = await courseWith(["Ana  Souza", "Bruno Lima", "", "ana souza"]);
    assert.deepEqual(participants.map((person) => person.name), ["Ana Souza", "Bruno Lima"]);
    await call("PATCH", `alunos/${participants[0].id}`, { attended: true });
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
    await call("PATCH", `alunos/${participants[0].id}`, { attended: true });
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
    assert.equal((await call("DELETE", `alunos/${person.id}`)).statusCode, 409);
    assert.equal((await call("PATCH", `alunos/${person.id}`, { attended: false })).statusCode, 409);
    await call("POST", `alunos/${person.id}/revogar`);
    assert.deepEqual((await app.inject(`/api/certificados/${person.code}`)).json(), { ok: true, status: "revoked", code: person.code });
    assert.equal((await app.inject(`/api/certificados/${person.code}/pdf`)).statusCode, 410);
    await call("POST", `alunos/${person.id}/revogar`, { revoked: false });
    assert.equal((await app.inject(`/api/certificados/${person.code}`)).json().status, "valid");
  });

  test("envia o link e o PDF por e-mail, e registra só o que foi enviado", async () => {
    const { course, person } = await issueFor("Ana <b> Souza");
    assert.equal((await call("POST", `alunos/${person.id}/enviar`)).json().error, "SEM_EMAIL");
    assert.equal((await call("PATCH", `alunos/${person.id}`, { email: "ana@" })).json().error, "EMAIL_INVALIDO");
    await call("PATCH", `alunos/${person.id}`, { email: "ana@exemplo.com" });

    mailer.failure = new Error("recusado");
    assert.equal((await call("POST", `alunos/${person.id}/enviar`)).json().error, "ERRO_ENVIO");
    assert.equal((await call("GET", `cursos/${course.id}`)).json().participants[0].emailed_at, null);

    mailer.failure = null;
    const after = (await call("POST", `alunos/${person.id}/enviar`)).json();
    assert.equal(after.participants[0].emailed_at, "2027-01-08 18:00:00");
    const [message] = mailer.sent;
    assert.deepEqual(message.envelope, { from: "contato@borgonove.com", to: "ana@exemplo.com" });
    assert.match(message.text, new RegExp(`/c/${person.code}\\n`));
    assert.equal(message.attachments[0].content.subarray(0, 5).toString(), "%PDF-");
    assert.ok(!JSON.stringify((await app.inject(`/api/certificados/${person.code}`)).json()).includes("exemplo.com"));

    await call("POST", `alunos/${person.id}/revogar`);
    assert.equal((await call("POST", `alunos/${person.id}/enviar`)).json().error, "REVOGADO");
    assert.equal((await call("POST", `alunos/${person.id}/enviar`, undefined, { cookie: "" })).statusCode, 401);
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

  async function requestCode(email) {
    const before = mailer.sent.length;
    const response = await student("POST", "/codigo", { email });
    // The message goes out after the answer.
    await new Promise((resolve) => setImmediate(resolve));
    return { response, code: mailer.sent.length > before ? mailer.sent.at(-1).text.match(/\b\d{6}\b/)[0] : null };
  }

  async function studentLogin(email) {
    const { code } = await requestCode(email);
    const response = await student("POST", "/entrar", { email, code });
    return response.headers["set-cookie"].split(";")[0];
  }

  test("o aluno entra com o código do e-mail e vê só os próprios cursos", async () => {
    const { course, participants } = await courseWith(["Ana Souza; ana@exemplo.com", "Bruno Lima; bruno@exemplo.com"]);
    await call("PATCH", `alunos/${participants[0].id}`, { attended: true });
    clock = Date.parse("2027-01-07T12:00:00Z");
    const ana = { cookie: await studentLogin("Ana@Exemplo.com ") };
    assert.equal((await student("GET", "", undefined, ana)).json().courses[0].status, "upcoming");

    clock = Date.parse("2027-01-08T21:00:00Z");
    const code = (await call("POST", `cursos/${course.id}/emitir`)).json().participants[0].code;
    const area = (await student("GET", "", undefined, ana)).json();
    assert.equal(area.email, "ana@exemplo.com");
    assert.deepEqual(area.courses.map((item) => [item.name, item.status, item.code]), [["Ana Souza", "valid", code]]);

    const bruno = { cookie: await studentLogin("bruno@exemplo.com") };
    assert.deepEqual((await student("GET", "", undefined, bruno)).json().courses.map((item) => [item.name, item.status]), [["Bruno Lima", "pending"]]);

    await call("POST", `alunos/${participants[0].id}/revogar`);
    const [revoked] = (await student("GET", "", undefined, ana)).json().courses;
    assert.deepEqual([revoked.status, revoked.code], ["revoked", undefined]);

    await student("POST", "/sair", undefined, ana);
    assert.deepEqual((await student("GET", "", undefined, ana)).json(), { ok: true, authenticated: false });
    clock += 8 * 24 * 60 * 60 * 1000;
    assert.equal((await student("GET", "", undefined, bruno)).json().authenticated, false);
  });

  test("a sessão do aluno não abre o painel, e o pedido de outro site é recusado", async () => {
    await courseWith(["Ana Souza; ana@exemplo.com"]);
    const cookie = await studentLogin("ana@exemplo.com");
    assert.equal((await call("GET", "cursos", undefined, { cookie })).statusCode, 401);
    assert.equal((await call("GET", "cursos", undefined, { cookie: cookie.replace("borgonove_aluno", "borgonove_admin") })).statusCode, 401);
    assert.equal((await student("POST", "/codigo", { email: "ana@exemplo.com" }, { origin: "https://outro.com" })).statusCode, 403);
  });

  test("não revela se o e-mail está cadastrado, nem quando o envio falha", async () => {
    await courseWith(["Ana Souza; ana@exemplo.com"]);
    const known = await requestCode("ana@exemplo.com");
    const unknown = await requestCode("outra@exemplo.com");
    mailer.failure = new Error("recusado");
    const failed = await requestCode("ana@exemplo.com");
    for (const { response } of [known, unknown, failed]) assert.deepEqual([response.statusCode, response.json()], [200, { ok: true }]);
    assert.ok(known.code);
    assert.equal(unknown.code, null);
    const wrong = await student("POST", "/entrar", { email: "outra@exemplo.com", code: "123456" });
    assert.deepEqual([wrong.statusCode, wrong.json().error], [401, "CODIGO_INVALIDO"]);
  });

  test("o código vale uma vez, por 10 minutos e para 5 tentativas", async () => {
    await courseWith(["Ana Souza; ana@exemplo.com"]);
    const email = "ana@exemplo.com";
    const enter = async (code) => (await student("POST", "/entrar", { email, code })).statusCode;

    const first = (await requestCode(email)).code;
    assert.equal(await enter(first), 200);
    assert.equal(await enter(first), 401);

    const expired = (await requestCode(email)).code;
    clock += 10 * 60 * 1000;
    assert.equal(await enter(expired), 401);

    const guessed = (await requestCode(email)).code;
    const wrong = guessed === "000000" ? "111111" : "000000";
    for (let i = 0; i < 5; i += 1) assert.equal(await enter(wrong), 401);
    assert.equal(await enter(guessed), 401);

    await requestCode(email);
    const limited = await requestCode(email);
    assert.deepEqual([limited.response.statusCode, limited.code], [429, null]);
  });

  test("consultas a códigos inexistentes são limitadas", async () => {
    for (let i = 0; i < 10; i += 1) {
      assert.equal((await app.inject("/api/certificados/IEC-2027-AAAAAA")).statusCode, 404);
    }
    assert.equal((await app.inject("/api/certificados/IEC-2027-AAAAAA")).statusCode, 429);
  });
});
