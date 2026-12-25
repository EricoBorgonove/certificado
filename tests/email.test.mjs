import assert from "node:assert/strict";
import { describe, test } from "node:test";
import nodemailer from "nodemailer";
import { readConfig } from "../server/config.js";
import { buildApprovalEmail } from "../server/email.js";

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
    assert.deepEqual(readConfig({ SMTP_USER: "contato@borgonove.com" }).mail, { from: "contato@borgonove.com", replyTo: "contato@borgonove.com" });
    assert.equal(readConfig({ MAIL_FROM: "Meu Bolso <a@borgonove.com>", MAIL_TO: "contato@borgonove.com" }).mail.replyTo, "contato@borgonove.com");
  });
});
