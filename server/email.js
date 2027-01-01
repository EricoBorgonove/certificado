import { formatHours, hasTimes } from "../shared/schedule.js";
import { WHATSAPP, whatsappUrl } from "../shared/whatsapp.js";
import { longDate, longPeriod, weekdayDate } from "./rules.js";

export const escapeHtml = (text) =>
  String(text).replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);

/** Shared look of the messages; `body` is already escaped HTML. */
const layout = (body) => `<!doctype html>
<html lang="pt-BR">
<body style="margin:0;padding:24px;background:#f1f5f9;font-family:Arial,Helvetica,sans-serif;color:#0f172a">
<div style="max-width:560px;margin:0 auto;padding:32px;background:#ffffff;border-radius:12px;font-size:16px;line-height:1.5">
${body}
</div>
</body>
</html>`;

const ACCESS_TEXTS = {
  invitation: {
    subject: "Complete seu cadastro na Borgonove Tech",
    intro: "Seu cadastro na Borgonove Tech foi iniciado. Crie a sua senha com o código abaixo e complete os seus dados.",
  },
  signup: {
    subject: "Confirme seu e-mail na Borgonove Tech",
    intro: "Use o código abaixo para confirmar o seu e-mail e criar a sua senha.",
  },
  // The admin changed the address: the old password no longer works.
  changed: {
    subject: "Confirme seu novo e-mail na Borgonove Tech",
    intro: "O e-mail do seu cadastro na Borgonove Tech foi trocado para este. Confirme com o código abaixo e crie a sua senha de novo.",
  },
  // The student asked for the change, in the student area.
  email: {
    subject: "Confirme seu novo e-mail na Borgonove Tech",
    intro: "Você pediu para trocar o e-mail do seu cadastro para este. Digite o código abaixo na área do aluno. Até lá, continua valendo o e-mail antigo.",
    button: "Abrir a área do aluno",
  },
  // The admin sent it, from the student's record.
  reset: {
    subject: "Cadastre uma nova senha na Borgonove Tech",
    intro: "Enviamos este e-mail para você cadastrar uma nova senha da área do aluno. Use o código abaixo. Até lá, a senha atual continua valendo.",
    button: "Cadastrar nova senha",
  },
  password: {
    subject: "Código para criar a sua senha",
    intro: "Use o código abaixo para criar ou trocar a sua senha da área do aluno.",
  },
};

/**
 * The code to create a password or to confirm a new e-mail; `kind` is a key of ACCESS_TEXTS. The name is
 * left out of "signup": there, whoever typed the address also typed the name.
 */
export function buildAccessEmail({ kind, name, email, code, url, validity, from, replyTo }) {
  const { subject, intro, button = "Criar senha" } = ACCESS_TEXTS[kind];
  const hello = kind === "signup" ? "Olá!" : `Olá, ${name.split(" ")[0]}!`;
  const help = `O código vale por ${validity} e só pode ser usado uma vez. Se você não esperava este e-mail, ignore.`;
  return {
    from: { name: "Borgonove Tech", address: from },
    to: email,
    replyTo,
    subject,
    text: `${hello}\n\n${intro}\n\nCódigo: ${code}\n\n${url}\n\n${help}\n\nBorgonove Tech\n`,
    html: layout(`<p style="margin:0 0 16px">${escapeHtml(hello)}</p>
<p style="margin:0 0 24px">${intro}</p>
<p style="margin:0 0 24px;font-size:30px;font-weight:bold;letter-spacing:4px">${code}</p>
<p style="margin:0 0 24px"><a href="${escapeHtml(url)}" style="display:inline-block;padding:12px 24px;background:#0f172a;color:#ffffff;border-radius:8px;text-decoration:none;font-weight:bold">${button}</a></p>
<p style="margin:0 0 16px">${help}</p>
<p style="margin:0;color:#475569;font-size:14px">Borgonove Tech</p>`),
    envelope: { from, to: email },
  };
}

/** Tells who signed up alone that the admin approved. */
export function buildApprovalEmail({ name, email, url, from, replyTo }) {
  const hello = `Olá, ${name.split(" ")[0]}!`;
  const intro = "Seu cadastro na Borgonove Tech foi aprovado. Seus cursos e certificados vão aparecer na área do aluno.";
  return {
    from: { name: "Borgonove Tech", address: from },
    to: email,
    replyTo,
    subject: "Seu cadastro foi aprovado",
    text: `${hello}\n\n${intro}\n\n${url}\n\nBorgonove Tech\n`,
    html: layout(`<p style="margin:0 0 16px">${escapeHtml(hello)}</p>
<p style="margin:0 0 24px">${intro}</p>
<p style="margin:0 0 24px"><a href="${escapeHtml(url)}" style="display:inline-block;padding:12px 24px;background:#0f172a;color:#ffffff;border-radius:8px;text-decoration:none;font-weight:bold">Abrir a área do aluno</a></p>
<p style="margin:0;color:#475569;font-size:14px">Borgonove Tech</p>`),
    envelope: { from, to: email },
  };
}

/** What the sign-up page says about the course: [[label, value]]. */
function courseLines(course, days) {
  return [
    ...days.map((day) => ["Data", [longDate(day.date), formatHours(day)].filter(Boolean).join(", ")]),
    ...placeLines(course, days),
  ].filter(([, value]) => value);
}

function placeLines(course, days) {
  return [
    [hasTimes(days) ? "Sobre o horário" : "Horário", course.schedule],
    ["Local", course.address],
    ["O que levar", course.signup_note],
  ].filter(([, value]) => value);
}

/** Tells who signed up alone that the pre-enrollment was received, and how to confirm it. */
export function buildPreEnrollmentEmail({ course, days, name, email, url, from, replyTo }) {
  const hello = `Olá, ${name.split(" ")[0]}!`;
  const intro = `Recebemos a sua pré-matrícula em ${course.name}.`;
  const next = `Sua matrícula será confirmada depois do pagamento, por Pix ou cartão. O QR Code e o código do Pix estão na área do aluno. Para pagar com cartão ou tirar dúvidas, fale com a gente no WhatsApp ${WHATSAPP}.`;
  const lines = [...courseLines(course, days), ...(course.price ? [["Valor", course.price]] : [])];
  const payUrl = whatsappUrl(course.name, { toPay: true });
  const help = "Você acompanha a situação da matrícula na área do aluno:";
  return {
    from: { name: "Borgonove Tech", address: from },
    to: email,
    replyTo,
    subject: `Pré-matrícula recebida: ${course.name}`,
    text: `${hello}\n\n${intro}\n\n${next}\n\n${payUrl}\n\n${lines.map(([label, value]) => `${label}: ${value}`).join("\n")}\n\n${help} ${url}\n\nBorgonove Tech\n`,
    html: layout(`<p style="margin:0 0 16px">${escapeHtml(hello)}</p>
<p style="margin:0 0 16px">${escapeHtml(intro)}</p>
<p style="margin:0 0 24px">${escapeHtml(next)}</p>
<p style="margin:0 0 24px"><a href="${escapeHtml(payUrl)}" style="display:inline-block;padding:12px 24px;background:#0f172a;color:#ffffff;border-radius:8px;text-decoration:none;font-weight:bold">Combinar o pagamento</a></p>
<p style="margin:0 0 24px">${lines.map(([label, value]) => `<strong>${label}:</strong> ${escapeHtml(value)}`).join("<br>")}</p>
<p style="margin:0 0 16px">${help} <a href="${escapeHtml(url)}" style="color:#0f172a">${escapeHtml(url.replace(/^https?:\/\//, ""))}</a></p>
<p style="margin:0;color:#475569;font-size:14px">Borgonove Tech</p>`),
    envelope: { from, to: email },
  };
}

/** Tells the student that the enrollment is confirmed, with what the sign-up page says about the course. */
export function buildEnrollmentEmail({ course, days, name, email, url, from, replyTo }) {
  const hello = `Olá, ${name.split(" ")[0]}!`;
  const intro = `Sua matrícula em ${course.name} está confirmada.`;
  const lines = courseLines(course, days);
  const help = "Na área do aluno você acompanha o curso e o conteúdo. Se ainda não criou a sua senha, escolha \"Primeiro acesso ou esqueci a senha\".";
  return {
    from: { name: "Borgonove Tech", address: from },
    to: email,
    replyTo,
    subject: `Matrícula confirmada: ${course.name}`,
    text: `${[hello, intro, lines.map(([label, value]) => `${label}: ${value}`).join("\n"), url, help].filter(Boolean).join("\n\n")}\n\nBorgonove Tech\n`,
    html: layout(`<p style="margin:0 0 16px">${escapeHtml(hello)}</p>
<p style="margin:0 0 24px">${escapeHtml(intro)}</p>
${lines.length > 0 ? `<p style="margin:0 0 24px">${lines.map(([label, value]) => `<strong>${label}:</strong> ${escapeHtml(value)}`).join("<br>")}</p>\n` : ""}<p style="margin:0 0 24px"><a href="${escapeHtml(url)}" style="display:inline-block;padding:12px 24px;background:#0f172a;color:#ffffff;border-radius:8px;text-decoration:none;font-weight:bold">Abrir a área do aluno</a></p>
<p style="margin:0 0 16px">${escapeHtml(help)}</p>
<p style="margin:0;color:#475569;font-size:14px">Borgonove Tech</p>`),
    envelope: { from, to: email },
  };
}

const CHANGE_MARKS = { date: " (nova data)", time: " (novo horário)" };

/** Tells the student that the class days changed; `change` comes from scheduleChange(). */
export function buildScheduleEmail({ course, change, name, email, url, from, replyTo }) {
  const { kind, old, days } = change;
  const several = days.length > 1;
  const hello = `Olá, ${name.split(" ")[0]}!`;
  const subject = kind === "time" ? "Novo horário" : several ? "Novas datas" : "Nova data";
  const intro = kind === "time" ? `O horário do seu curso mudou: ${course.name}.` : several ? `As datas do seu curso mudaram: ${course.name}.` : `A data do seu curso mudou: ${course.name}.`;
  const when = (day) => [weekdayDate(day.date), formatHours(day)].filter(Boolean).join(", ");
  // With one day there is nothing to tell apart.
  const blocks = [
    ["Como ficou", days.map((day) => when(day) + (several && day.changed ? CHANGE_MARKS[day.changed] : ""))],
    ["Não vale mais", old.map(when)],
  ].filter(([, items]) => items.length > 0);
  const lines = placeLines(course, days);
  const next = `Sua inscrição continua valendo, e você não precisa fazer nada. Se não puder participar, fale com a gente no WhatsApp ${WHATSAPP}.`;
  const chat = whatsappUrl(course.name);
  const help = "As datas também estão na área do aluno:";
  return {
    from: { name: "Borgonove Tech", address: from },
    to: email,
    replyTo,
    subject: `${subject}: ${course.name}`,
    text: `${[
      hello,
      intro,
      ...blocks.map(([title, items]) => `${title}:\n${items.join("\n")}`),
      lines.map(([label, value]) => `${label}: ${value}`).join("\n"),
      next,
      chat,
      `${help} ${url}`,
    ].filter(Boolean).join("\n\n")}\n\nBorgonove Tech\n`,
    html: layout(`<p style="margin:0 0 16px">${escapeHtml(hello)}</p>
<p style="margin:0 0 24px">${escapeHtml(intro)}</p>
${blocks.map(([title, items], index) => `<p style="margin:0 0 24px${index === 0 ? ";font-size:18px" : ";color:#475569"}"><strong>${title}:</strong><br>${items.map(escapeHtml).join("<br>")}</p>\n`).join("")}${lines.length > 0 ? `<p style="margin:0 0 24px">${lines.map(([label, value]) => `<strong>${label}:</strong> ${escapeHtml(value)}`).join("<br>")}</p>\n` : ""}<p style="margin:0 0 24px">${escapeHtml(next)}</p>
<p style="margin:0 0 24px"><a href="${escapeHtml(chat)}" style="display:inline-block;padding:12px 24px;background:#0f172a;color:#ffffff;border-radius:8px;text-decoration:none;font-weight:bold">Falar no WhatsApp</a></p>
<p style="margin:0 0 16px">${help} <a href="${escapeHtml(url)}" style="color:#0f172a">${escapeHtml(url.replace(/^https?:\/\//, ""))}</a></p>
<p style="margin:0;color:#475569;font-size:14px">Borgonove Tech</p>`),
    envelope: { from, to: email },
  };
}

/** A notice to the admin about a student, with the link of the course. Replying writes to the student. */
function buildAdminNotice({ title, subject, lines, student, url, from, notifyTo }) {
  return {
    from: { name: "Borgonove Tech", address: from },
    to: notifyTo,
    replyTo: { name: student.name, address: student.email },
    subject,
    text: `${title}\n\n${lines.map(([label, value]) => `${label}: ${value}`).join("\n")}\n\n${url}\n\nBorgonove Tech\n`,
    html: layout(`<p style="margin:0 0 16px;font-size:20px;font-weight:bold">${escapeHtml(title)}</p>
<p style="margin:0 0 24px">${lines.map(([label, value]) => `<strong>${label}:</strong> ${escapeHtml(value)}`).join("<br>")}</p>
<p style="margin:0 0 24px"><a href="${escapeHtml(url)}" style="display:inline-block;padding:12px 24px;background:#0f172a;color:#ffffff;border-radius:8px;text-decoration:none;font-weight:bold">Abrir o curso no painel</a></p>
<p style="margin:0;color:#475569;font-size:14px">Borgonove Tech</p>`),
    envelope: { from, to: notifyTo },
  };
}

const studentLines = (course, student) => [["Curso", course], ["Aluno", student.name], ["E-mail", student.email], ["Telefone", student.phone || "ainda não informado"]];

/** Tells the admin that someone entered a course alone. */
export function buildSignupNotice({ course, student, ...message }) {
  const status = course.self_paced ? "Matriculado, com acesso na hora (curso livre)" : "Pré-matriculado, aguardando pagamento";
  return buildAdminNotice({
    title: "Nova inscrição",
    subject: `Nova inscrição: ${student.name} em ${course.name}`,
    lines: [...studentLines(course.name, student), ["Situação", status]],
    student,
    ...message,
  });
}

/** Tells the admin that a student sent the payment receipt, still to be checked. */
export function buildReceiptNotice({ course, price, student, ...message }) {
  return buildAdminNotice({
    title: "Comprovante de pagamento recebido",
    subject: `Comprovante recebido: ${student.name} em ${course}`,
    lines: [...studentLines(course, student), ...(price ? [["Valor do curso", price]] : []), ["O que fazer", "confira o pagamento na sua conta e, em Alunos do curso, clique em Dar baixa"]],
    student,
    ...message,
  });
}

/** The message that delivers a certificate: the link, and the PDF attached. */
export function buildCertificateEmail({ course, name, email, code, url, pdf, from, replyTo }) {
  const firstName = name.split(" ")[0];
  const intro = `Seu certificado de ${course.name}, realizado em ${longPeriod(course.event_date, course.end_date)}, está pronto.`;
  const help = "Na página do certificado você baixa o PDF e adiciona ao LinkedIn. O PDF também está anexado.";
  return {
    from: { name: "Borgonove Tech", address: from },
    to: { name, address: email },
    replyTo,
    subject: `Seu certificado: ${course.name}`,
    text: `Olá, ${firstName}!\n\n${intro}\n\n${url}\n\n${help}\n\nCódigo de validação: ${code}\n\nBorgonove Tech\n`,
    html: layout(`<p style="margin:0 0 16px">Olá, ${escapeHtml(firstName)}!</p>
<p style="margin:0 0 24px">${escapeHtml(intro)}</p>
<p style="margin:0 0 24px"><a href="${escapeHtml(url)}" style="display:inline-block;padding:12px 24px;background:#0f172a;color:#ffffff;border-radius:8px;text-decoration:none;font-weight:bold">Ver certificado</a></p>
<p style="margin:0 0 16px">${escapeHtml(help)}</p>
<p style="margin:0;color:#475569;font-size:14px">Código de validação: ${escapeHtml(code)}<br>Borgonove Tech</p>`),
    attachments: [{ filename: `certificado-${code}.pdf`, content: pdf, contentType: "application/pdf" }],
    // The envelope sender stays on our domain (SPF/DMARC).
    envelope: { from, to: email },
  };
}
