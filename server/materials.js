import { Readable } from "node:stream";
import { COURSE_TEXT_MAX, DESCRIPTION_MAX, extensionOf, MATERIAL_MAX_BYTES, MATERIAL_TYPES } from "../shared/materials.js";
import { CertificateError, cleanText } from "./rules.js";
import { FRAMED_BY_SITE } from "./security.js";

export function normalizeTitle(value) {
  const title = cleanText(value);
  if (!title) throw new CertificateError("CAMPO_OBRIGATORIO", 400, "title");
  if (title.length > 160) throw new CertificateError("TEXTO_LONGO", 400, "title");
  return title;
}

/** The text is Markdown, as the editor saves it: the line breaks stay. */
export function normalizeText(input) {
  const title = normalizeTitle(input?.title);
  const text = typeof input?.text === "string" ? input.text.trim() : "";
  if (!text) throw new CertificateError("CAMPO_OBRIGATORIO", 400, "text");
  if (text.length > COURSE_TEXT_MAX) throw new CertificateError("TEXTO_LONGO", 400, "text");
  return { title, text };
}

/** Plain text shown with the item; the line breaks stay. */
export function normalizeDescription(value) {
  const description = typeof value === "string" ? value.normalize("NFC").replace(/\r\n?/g, "\n").trim() : "";
  if (description.length > DESCRIPTION_MAX) throw new CertificateError("TEXTO_LONGO", 400, "description");
  return description;
}

/** The ids with one of them a place up (-1) or down (1); at the ends nothing changes. */
export function moveId(ids, id, direction) {
  const from = ids.indexOf(id);
  const to = from + (direction === "up" ? -1 : 1);
  if (to < 0 || to >= ids.length) return ids;
  const moved = [...ids];
  [moved[from], moved[to]] = [moved[to], moved[from]];
  return moved;
}

/** Only web addresses: "javascript:" and the like never reach the student's page. */
export function normalizeLink(input) {
  const title = normalizeTitle(input?.title);
  const text = cleanText(input?.url);
  const url = URL.canParse(text) ? new URL(text) : null;
  if (!url || !["http:", "https:"].includes(url.protocol)) throw new CertificateError("LINK_INVALIDO", 400, "url");
  if (url.href.length > 1000) throw new CertificateError("TEXTO_LONGO", 400, "url");
  return { title, url: url.href, description: normalizeDescription(input?.description) };
}

export function normalizeFile({ title, fileName, description }, content) {
  const name = cleanText(fileName).replace(/[/\\]/g, "-");
  if (!Object.hasOwn(MATERIAL_TYPES, extensionOf(name))) throw new CertificateError("TIPO_DE_ARQUIVO", 400, "file");
  if (name.length > 160) throw new CertificateError("TEXTO_LONGO", 400, "file");
  if (!Buffer.isBuffer(content) || content.length === 0) throw new CertificateError("ARQUIVO_VAZIO", 400, "file");
  if (content.length > MATERIAL_MAX_BYTES) throw new CertificateError("ARQUIVO_GRANDE", 413, "file");
  return { title: normalizeTitle(title), description: normalizeDescription(description), fileName: name, content };
}

/** Sends the file with the type of its extension. A PDF opens in the browser; the rest is downloaded. */
export function sendMaterial(reply, { file_name: name, file_size: size }, chunks) {
  const extension = extensionOf(name);
  const ascii = name.normalize("NFD").replace(/[^\x20-\x7e]/g, "").replace(/["\\]/g, "");
  const encoded = encodeURIComponent(name).replace(/['()*]/g, (char) => `%${char.charCodeAt(0).toString(16).toUpperCase()}`);
  // The page of the item shows the PDF in a frame.
  if (extension === "pdf") reply.headers(FRAMED_BY_SITE);
  return reply
    .type(MATERIAL_TYPES[extension])
    .header("Content-Length", size)
    .header("Content-Disposition", `${extension === "pdf" ? "inline" : "attachment"}; filename="${ascii}"; filename*=UTF-8''${encoded}`)
    .header("Cache-Control", "private, no-store")
    .header("X-Robots-Tag", "noindex")
    .send(Readable.from(chunks));
}
