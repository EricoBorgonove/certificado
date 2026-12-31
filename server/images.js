import { randomBytes } from "node:crypto";
import { CertificateError } from "./rules.js";

/** The type by the first bytes: the name and the header sent by the browser prove nothing. */
function typeOf(content) {
  const start = content.toString("latin1", 0, 12);
  if (start.startsWith("\x89PNG\r\n\x1a\n")) return "image/png";
  if (start.startsWith("\xff\xd8\xff")) return "image/jpeg";
  if (/^GIF8[79]a/.test(start)) return "image/gif";
  if (start.startsWith("RIFF") && start.slice(8) === "WEBP") return "image/webp";
  return null;
}

/** An image to be stored, with an id that cannot be guessed. */
export function normalizeImage(content) {
  if (!Buffer.isBuffer(content) || content.length === 0) throw new CertificateError("ARQUIVO_VAZIO", 400, "file");
  const type = typeOf(content);
  if (!type) throw new CertificateError("IMAGEM_INVALIDA", 400, "file");
  return { id: randomBytes(16).toString("hex"), type, content };
}

export const isImageId = (value) => /^[0-9a-f]{32}$/.test(value);
