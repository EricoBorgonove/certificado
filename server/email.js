import { longDate } from "./rules.js";

const escapeHtml = (text) =>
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

/** The message with the six-digit code of the student area. */
export function buildLoginCodeEmail({ email, code, minutes, from, replyTo }) {
  const intro = "Use este código para entrar na área do aluno:";
  const help = `Ele vale por ${minutes} minutos e só pode ser usado uma vez. Se você não pediu o código, ignore este e-mail.`;
  return {
    from: { name: "Borgonove Tech", address: from },
    to: email,
    replyTo,
    subject: `${code} é o seu código de acesso`,
    text: `${intro}\n\n${code}\n\n${help}\n\nBorgonove Tech\n`,
    html: layout(`<p style="margin:0 0 16px">${intro}</p>
<p style="margin:0 0 24px;font-size:32px;font-weight:bold;letter-spacing:6px">${code}</p>
<p style="margin:0 0 16px">${help}</p>
<p style="margin:0;color:#475569;font-size:14px">Borgonove Tech</p>`),
    envelope: { from, to: email },
  };
}

/** The message that delivers a certificate: the link, and the PDF attached. */
export function buildCertificateEmail({ course, name, email, code, url, pdf, from, replyTo }) {
  const firstName = name.split(" ")[0];
  const intro = `Seu certificado de ${course.name}, realizado em ${longDate(course.event_date)}, está pronto.`;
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
