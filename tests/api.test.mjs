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
    assert.equal(statements.length, 6);
    for (const statement of statements) assert.match(statement, /^CREATE TABLE IF NOT EXISTS cert_/);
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

  async function courseWith(names) {
    const { course } = (await call("POST", "cursos", COURSE)).json();
    const { participants } = (await call("POST", `cursos/${course.id}/alunos`, { names })).json();
    return { course, participants };
  }

  async function issueFor(name) {
    const { course, participants } = await courseWith([name]);
    await call("PATCH", `matriculas/${participants[0].id}`, { status: "finished" });
    const issued = (await call("POST", `cursos/${course.id}/emitir`)).json();
    return { course, person: issued.participants[0] };
  }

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

  async function askLink(email) {
    const before = mailer.sent.length;
    const response = await student("POST", "/senha/pedir", { email });
    // The message goes out after the answer.
    await new Promise((resolve) => setImmediate(resolve));
    return { response, token: mailer.sent.length > before ? mailer.sent.at(-1).text.match(/\/senha#(\S+)/)[1] : null };
  }
  async function createPassword(email, password = "senha-da-ana") {
    const { token } = await askLink(email);
    return cookieOf(await student("POST", "/senha", { token, password }));
  }

  test("o aluno cria a senha pelo link, entra no mesmo login e vê só os próprios cursos", async () => {
    const { course, participants } = await courseWith(["Ana Souza; ana@exemplo.com", "Bruno Lima; bruno@exemplo.com"]);
    assert.equal((await signIn("ana@exemplo.com", "senha-da-ana")).statusCode, 401);
    await createPassword("Ana@Exemplo.com ");

    const login = await signIn("Ana@exemplo.com", "senha-da-ana");
    assert.deepEqual(login.json(), { ok: true, role: "student" });
    const ana = { cookie: cookieOf(login) };
    const area = (await student("GET", "", undefined, ana)).json();
    assert.deepEqual([area.name, area.courses.map((item) => [item.course, item.status, item.code])], ["Ana Souza", [[COURSE.name, "enrolled", undefined]]]);

    await call("PATCH", `matriculas/${participants[0].id}`, { status: "finished" });
    const { code } = (await call("POST", `cursos/${course.id}/emitir`)).json().participants[0];
    assert.equal((await student("GET", "", undefined, ana)).json().courses[0].code, code);
    await call("POST", `matriculas/${participants[0].id}/revogar`);
    const [revoked] = (await student("GET", "", undefined, ana)).json().courses;
    assert.deepEqual([revoked.revoked, revoked.code], [true, undefined]);

    await student("POST", "/sair", {}, ana);
    assert.deepEqual((await student("GET", "", undefined, ana)).json(), { ok: true, authenticated: false });
  });

  test("a sessão do aluno não abre o painel", async () => {
    await courseWith(["Ana Souza; ana@exemplo.com"]);
    const cookie = await createPassword("ana@exemplo.com");
    for (const value of [cookie, cookie.replace("borgonove_aluno", "borgonove_admin")]) {
      assert.equal((await call("GET", "alunos", undefined, { cookie: value })).statusCode, 401);
    }
    assert.equal((await signIn("erico", PASSWORD)).json().role, "admin");
  });

  test("pedir o link não revela se o e-mail está cadastrado", async () => {
    await courseWith(["Ana Souza; ana@exemplo.com"]);
    const known = await askLink("ana@exemplo.com");
    const unknown = await askLink("outra@exemplo.com");
    mailer.failure = new Error("recusado");
    const failed = await askLink("ana@exemplo.com");
    for (const { response } of [known, unknown, failed]) assert.deepEqual([response.statusCode, response.json()], [200, { ok: true }]);
    assert.ok(known.token);
    assert.equal(unknown.token, null);
    assert.equal((await student("POST", "/senha/pedir", { email: "ana@exemplo.com" }, { origin: "https://outro.com" })).statusCode, 403);
    await askLink("ana@exemplo.com");
    await askLink("ana@exemplo.com");
    assert.equal((await askLink("ana@exemplo.com")).response.statusCode, 429);
  });

  test("o link vale uma vez e por 1 hora, e trocar a senha encerra as outras sessões", async () => {
    await courseWith(["Ana Souza; ana@exemplo.com"]);
    const old = { cookie: await createPassword("ana@exemplo.com") };
    const save = async (token, password) => (await student("POST", "/senha", { token, password })).json();

    const { token } = await askLink("ana@exemplo.com");
    assert.equal((await save(token, "curta")).error, "SENHA_CURTA");
    assert.equal((await save(token, "é".repeat(37))).error, "SENHA_LONGA");
    assert.equal((await save(token, "senha-nova-1")).ok, true);
    assert.equal((await save(token, "senha-nova-2")).error, "LINK_INVALIDO");
    assert.equal((await student("GET", "", undefined, old)).json().authenticated, false);

    const late = await askLink("ana@exemplo.com");
    clock += 60 * 60 * 1000;
    assert.equal((await save(late.token, "senha-nova-3")).error, "LINK_INVALIDO");
  });

  test("cadastro: e-mail único, convite, e trocar o e-mail derruba o acesso antigo", async () => {
    const add = (name, email) => call("POST", "alunos", { name, email });
    const [ana] = (await add("Ana Souza", "ana@exemplo.com")).json().students;
    assert.equal((await add("Outra Ana", "ANA@exemplo.com")).json().error, "EMAIL_EM_USO");
    assert.equal((await call("POST", `alunos/${ana.id}/convite`)).statusCode, 200);
    assert.match(mailer.sent.at(-1).text, /https:\/\/certificados\.borgonove\.com\/senha#/);

    const cookie = await createPassword("ana@exemplo.com");
    assert.equal((await call("GET", "alunos")).json().students[0].has_password, 1);
    await call("PUT", `alunos/${ana.id}`, { name: "Ana Souza", email: "ana.souza@exemplo.com" });
    assert.equal((await student("GET", "", undefined, { cookie })).json().authenticated, false);
    assert.equal((await signIn("ana.souza@exemplo.com", "senha-da-ana")).statusCode, 401);

    // The same person in two courses is one student.
    const { course, participants } = await courseWith(["Ana S.; ana.souza@exemplo.com"]);
    assert.deepEqual([participants[0].student_id, participants[0].name], [ana.id, "Ana Souza"]);
    assert.equal((await call("POST", `cursos/${course.id}/matriculas`, { studentId: ana.id })).json().error, "JA_MATRICULADO");
    assert.equal((await call("DELETE", `alunos/${ana.id}`)).json().error, "ALUNO_COM_CURSO");
    await call("DELETE", `matriculas/${participants[0].id}`);
    assert.deepEqual((await call("DELETE", `alunos/${ana.id}`)).json().students, []);
  });

  test("chamada: só matriculados, um registro por dia, e finaliza quem foi a todas as aulas", async () => {
    const { course, participants } = await courseWith(["Ana Souza", "Bruno Lima", "Carla Dias", "Davi Reis"]);
    const [ana, bruno, carla, davi] = participants.map((person) => person.id);
    await call("PATCH", `matriculas/${carla}`, { status: "pending" });
    await call("PATCH", `matriculas/${davi}`, { status: "canceled" });
    assert.equal((await call("PATCH", `matriculas/${davi}`, { status: "outra" })).json().error, "SITUACAO_INVALIDA");
    assert.equal((await call("POST", `cursos/${course.id}/finalizar`)).json().error, "SEM_CHAMADA");

    const roll = (date, present) => call("PUT", `cursos/${course.id}/chamada`, { date, present });
    assert.equal((await roll("2027-01-09", [ana])).json().error, "DATA_CHAMADA_INVALIDA");
    await roll("2027-01-07", [ana]);
    assert.deepEqual((await roll("2027-01-07", [ana, bruno, carla])).json().classes, [{ date: "2027-01-07", present: [ana, bruno] }]);
    await roll("2027-01-08", [ana]);
    const statuses = (await call("POST", `cursos/${course.id}/finalizar`)).json().participants.map((person) => person.status);
    assert.deepEqual(statuses, ["finished", "enrolled", "pending", "canceled"]);
    const after = (await call("DELETE", `cursos/${course.id}/chamada/2027-01-08`)).json();
    assert.deepEqual(after.classes.map((day) => day.date), ["2027-01-07"]);
  });

  test("consultas a códigos inexistentes são limitadas", async () => {
    for (let i = 0; i < 10; i += 1) {
      assert.equal((await app.inject("/api/certificados/IEC-2027-AAAAAA")).statusCode, 404);
    }
    assert.equal((await app.inject("/api/certificados/IEC-2027-AAAAAA")).statusCode, 429);
  });
});
