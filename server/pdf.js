import { fileURLToPath } from "node:url";
import PDFDocument from "pdfkit";
import QRCode from "qrcode";
import { longPeriod } from "./rules.js";

const asset = (name) => fileURLToPath(new URL(`./assets/${name}`, import.meta.url));

const FONTS = {
  regular: asset("fonts/inter-latin-400-normal.woff"),
  bold: asset("fonts/inter-latin-700-normal.woff"),
  title: asset("fonts/space-grotesk-latin-700-normal.woff"),
};

// The approved model (dark, option 3) was drawn in CSS pixels on an A4
// landscape page. Coordinates below are the same; the page is scaled.
const WIDTH = 1123;
const HEIGHT = 794;
const A4 = [841.89, 595.28];
const LEFT = 64;
const BOTTOM = HEIGHT - 58;

const COLORS = {
  background: "#0f172a",
  text: "#ffffff",
  muted: "#cbd5e1",
  purple: "#5d14a5",
  orange: "#f25c04",
  orangeText: "#ff8a45",
};

/** Draws text the way CSS does (line-height split above and below); returns the bottom. */
function write(doc, text, { font, size, lineHeight, color, x = LEFT, top, width = 720, align = "left", spacing = 0 }) {
  doc.font(FONTS[font]).fontSize(size);
  const natural = doc.currentLineHeight(true);
  const line = size * lineHeight;
  const options = { width, align, characterSpacing: spacing * size, lineGap: line - natural };
  const height = doc.heightOfString(text, options);
  doc.fillColor(color).text(text, x, top + (line - natural) / 2, options);
  return top + height;
}

/** Largest size, from `sizes`, in which the name takes one line (or two in the smallest). */
function nameSize(doc, name) {
  doc.font(FONTS.title);
  const fits = (size) => doc.fontSize(size).widthOfString(name, { characterSpacing: -0.03 * size }) <= 715;
  return [56, 52, 48, 44, 40].find(fits) ?? 40;
}

function drawQrCode(doc, url, x, y, size) {
  const { modules } = QRCode.create(url, { errorCorrectionLevel: "M" });
  const quiet = 3;
  const cell = size / (modules.size + quiet * 2);
  doc.rect(x, y, size, size).fill("#ffffff");
  for (let row = 0; row < modules.size; row += 1) {
    for (let column = 0; column < modules.size; column += 1) {
      if (modules.get(row, column)) doc.rect(x + (column + quiet) * cell, y + (row + quiet) * cell, cell, cell);
    }
  }
  doc.fill(COLORS.background);
  doc.link(x, y, size, size, url);
}

/** The certificate as a PDF buffer: one A4 landscape page. */
export async function renderCertificate({ course, name, code, validationUrl }) {
  const doc = new PDFDocument({
    size: A4,
    margin: 0,
    lang: "pt-BR",
    info: { Title: `Certificado: ${course.name}`, Author: "Borgonove Tech", Subject: `Código de validação ${code}` },
  });
  const chunks = [];
  const finished = new Promise((resolve, reject) => {
    doc.on("data", (chunk) => chunks.push(chunk));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);
  });

  doc.scale(A4[0] / WIDTH, A4[1] / HEIGHT);
  // PDFKit compares text positions with the unscaled page height; without
  // this, text low on the page would start a new one.
  doc.page.margins.bottom = -HEIGHT;
  doc.rect(0, 0, WIDTH, HEIGHT).fill(COLORS.background);
  doc.lineWidth(46);
  doc.path("M830 -40v250").stroke(COLORS.purple);
  doc.circle(980, 210, 150).stroke(COLORS.purple);
  doc.path("M1160 356h-120a92 92 0 0 0 0 184h120").stroke(COLORS.orange);
  doc.image(asset("logo.png"), LEFT, 58, { width: 270 });

  let y = 58 + 270 * (112 / 745) + 58;
  y = write(doc, "Certificado de participação concedido a", { font: "regular", size: 20, lineHeight: 1.4, color: COLORS.muted, top: y });
  y = write(doc, name, { font: "title", size: nameSize(doc, name), lineHeight: 1.1, spacing: -0.03, color: COLORS.text, top: y + 8 });
  y = write(doc, course.completion_text, { font: "regular", size: 18, lineHeight: 1.4, color: COLORS.muted, top: y + 28 });
  y = write(doc, course.name, { font: "title", size: 32, lineHeight: 1.2, spacing: -0.02, color: COLORS.orangeText, top: y + 4 });

  y += 14;
  const summary = `${longPeriod(course.event_date, course.end_date)}, ${course.place}. Carga horária: `;
  const hours = `${course.hours} ${course.hours === 1 ? "hora" : "horas"}`;
  write(doc, summary, { font: "regular", size: 18, lineHeight: 1.5, color: COLORS.text, top: y });
  doc.font(FONTS.regular).fontSize(18);
  const summaryWidth = doc.widthOfString(summary);
  y = write(doc, `${hours}.`, { font: "bold", size: 18, lineHeight: 1.5, color: COLORS.text, x: LEFT + summaryWidth, top: y });

  if (course.content) {
    const text = `Conteúdo: ${course.content}`;
    const limit = BOTTOM - 57 - 80;
    // Long contents shrink instead of reaching the signature.
    const size = [16, 15, 14, 13, 12].find((candidate) => {
      doc.font(FONTS.regular).fontSize(candidate);
      const gap = candidate * 1.5 - doc.currentLineHeight(true);
      return y + 22 + doc.heightOfString(text, { width: 660, lineGap: gap }) <= limit;
    }) ?? 11;
    doc.font(FONTS.bold).fontSize(size);
    const gap = size * 1.5 - doc.currentLineHeight(true);
    doc
      .fillColor(COLORS.text)
      .text("Conteúdo: ", LEFT, y + 22 + gap / 2, { width: 660, lineGap: gap, continued: true })
      .font(FONTS.regular)
      .fillColor(COLORS.muted)
      .text(course.content);
  }

  const signatureLine = BOTTOM - 56;
  if (course.signature) {
    doc.image(course.signature, LEFT, signatureLine - 78, { fit: [280, 74], valign: "bottom" });
  }
  doc.rect(LEFT, signatureLine, 320, 1.5).fill(COLORS.text);
  y = write(doc, course.instructor_name, { font: "bold", size: 16, lineHeight: 1.4, color: COLORS.text, top: signatureLine + 11.5, width: 420 });
  write(doc, course.instructor_role, { font: "regular", size: 16, lineHeight: 1.4, color: COLORS.muted, top: y, width: 420 });

  const qrSize = 124;
  const qrX = WIDTH - 64 - qrSize;
  drawQrCode(doc, validationUrl, qrX, BOTTOM - qrSize, qrSize);
  const right = { x: qrX - 20 - 340, width: 340, align: "right" };
  y = write(doc, "Código de validação", { ...right, font: "regular", size: 16, lineHeight: 1.4, color: COLORS.muted, top: BOTTOM - 71.2 });
  y = write(doc, code, { ...right, font: "bold", size: 18, lineHeight: 1.4, color: COLORS.text, top: y });
  write(doc, new URL(validationUrl).host, { ...right, font: "regular", size: 14, lineHeight: 1.4, color: COLORS.muted, top: y + 4 });

  doc.end();
  return finished;
}
