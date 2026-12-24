import { Readable } from "node:stream";
import { extensionOf, MATERIAL_MAX_BYTES, MATERIAL_TYPES } from "../shared/materials.js";
import { CertificateError, cleanText } from "./rules.js";

function normalizeTitle(value) {
  const title = cleanText(value);
  if (!title) throw new CertificateError("CAMPO_OBRIGATORIO", 400, "title");
  if (title.length > 160) throw new CertificateError("TEXTO_LONGO", 400, "title");
  return title;
}

/** Only web addresses: "javascript:" and the like never reach the student's page. */
export function normalizeLink(input) {
  const title = normalizeTitle(input?.title);
  const text = cleanText(input?.url);
  const url = URL.canParse(text) ? new URL(text) : null;
  if (!url || !["http:", "https:"].includes(url.protocol)) throw new CertificateError("LINK_INVALIDO", 400, "url");
  if (url.href.length > 1000) throw new CertificateError("TEXTO_LONGO", 400, "url");
  return { title, url: url.href };
}

export function normalizeFile({ title, fileName }, content) {
  const name = cleanText(fileName).replace(/[/\\]/g, "-");
  if (!Object.hasOwn(MATERIAL_TYPES, extensionOf(name))) throw new CertificateError("TIPO_DE_ARQUIVO", 400, "file");
  if (name.length > 160) throw new CertificateError("TEXTO_LONGO", 400, "file");
  if (!Buffer.isBuffer(content) || content.length === 0) throw new CertificateError("ARQUIVO_VAZIO", 400, "file");
  if (content.length > MATERIAL_MAX_BYTES) throw new CertificateError("ARQUIVO_GRANDE", 413, "file");
  return { title: normalizeTitle(title), fileName: name, content };
}

/** Sends the file with the type of its extension. A PDF opens in the browser; the rest is downloaded. */
export function sendMaterial(reply, { file_name: name, file_size: size }, chunks) {
  const extension = extensionOf(name);
  const ascii = name.normalize("NFD").replace(/[^\x20-\x7e]/g, "").replace(/["\\]/g, "");
  const encoded = encodeURIComponent(name).replace(/['()*]/g, (char) => `%${char.charCodeAt(0).toString(16).toUpperCase()}`);
  return reply
    .type(MATERIAL_TYPES[extension])
    .header("Content-Length", size)
    .header("Content-Disposition", `${extension === "pdf" ? "inline" : "attachment"}; filename="${ascii}"; filename*=UTF-8''${encoded}`)
    .header("Cache-Control", "private, no-store")
    .header("X-Robots-Tag", "noindex")
    .send(Readable.from(chunks));
}
