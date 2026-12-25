import assert from "node:assert/strict";
import { describe, test } from "node:test";
import nodemailer from "nodemailer";
import { readConfig } from "../server/config.js";
import { buildApprovalEmail, buildSignupNotice } from "../server/email.js";

async function send(env) {
  const { mail } = readConfig(env);
  const transport = nodemailer.createTransport({ streamTransport: true, buffer: true, newline: "unix" });
  const info = await transport.sendMail(buildApprovalEmail({ name: "Ana Souza", email: "ana@exemplo.com", url: "https://exemplo.com", ...mail }));
  return { envelope: info.envelope, from: /^From: (.*(?:\n[ \t].*)*)/m.exec(info.message.toString())[1] };
}

describe("remetente", () => {
  for (const MAIL_FROM of [
    "nao-responda@borgonove.com",
    "Meu Bolso <nao-responda@borgonove.com>",
    '"Meu Bolso" <nao-responda@borgonove.com>',
    " <nao-responda@borgonove.com> ",
  ]) {
    test(`MAIL_FROM ${MAIL_FROM} sai como Borgonove Tech`, async () => {
      const { from, envelope } = await send({ MAIL_FROM });
      assert.equal(from, "Borgonove Tech <nao-responda@borgonove.com>");
      assert.equal(envelope.from, "nao-responda@borgonove.com");
    });
  }

  test("sem MAIL_FROM, usa o usuário do SMTP; as respostas vão para MAIL_TO", () => {
    assert.deepEqual(readConfig({ SMTP_USER: "contato@borgonove.com" }).mail, { from: "contato@borgonove.com", replyTo: "contato@borgonove.com", notifyTo: "contato@borgonove.com" });
    assert.equal(readConfig({ MAIL_FROM: "Meu Bolso <a@borgonove.com>", MAIL_TO: "contato@borgonove.com" }).mail.replyTo, "contato@borgonove.com");
  });
});

describe("aviso de nova inscrição", () => {
  const student = { name: "Ana <b>Souza</b>", email: "ana@exemplo.com", phone: null };
  const build = (course) => buildSignupNotice({ course, student, url: "https://exemplo.com/admin/cursos/1", ...readConfig({ MAIL_FROM: "nao-responda@borgonove.com", MAIL_TO: "contato@borgonove.com" }).mail });

  test("vai para MAIL_TO, ou NOTIFY_TO quando houver, e a resposta vai para o aluno", () => {
    const message = build({ name: "Imersão", self_paced: 0 });
    assert.deepEqual([message.to, message.envelope.to, message.replyTo.address], ["contato@borgonove.com", "contato@borgonove.com", "ana@exemplo.com"]);
    assert.equal(readConfig({ MAIL_TO: "contato@borgonove.com", NOTIFY_TO: "erico@exemplo.com" }).mail.notifyTo, "erico@exemplo.com");
  });

  test("mostra a situação e escapa o que o aluno digitou", () => {
    const { text, html } = build({ name: "Imersão", self_paced: 0 });
    assert.match(text, /Situação: Pré-matriculado, aguardando pagamento/);
    assert.match(text, /Telefone: ainda não informado/);
    assert.ok(html.includes("Ana &lt;b&gt;Souza&lt;/b&gt;"));
    assert.match(build({ name: "Python", self_paced: 1 }).text, /Situação: Matriculado, com acesso na hora/);
  });
});
