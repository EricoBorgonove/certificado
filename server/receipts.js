import { extensionOf } from "../shared/materials.js";
import { RECEIPT_MAX_BYTES, RECEIPT_TYPES } from "../shared/receipt.js";
import { CertificateError, cleanText } from "./rules.js";

// How each type of file begins.
const SIGNATURES = {
  "application/pdf": Buffer.from("%PDF-"),
  "image/png": Buffer.from([0x89, 0x50, 0x4e, 0x47]),
  "image/jpeg": Buffer.from([0xff, 0xd8, 0xff]),
};

/** The content must be of the type of the extension: the admin opens the file in the browser. */
export function normalizeReceipt(fileName, content) {
  const name = cleanText(fileName).replace(/[/\\]/g, "-");
  const extension = extensionOf(name);
  if (!Object.hasOwn(RECEIPT_TYPES, extension)) throw new CertificateError("TIPO_DE_ARQUIVO", 400, "file");
  if (!Buffer.isBuffer(content) || content.length === 0) throw new CertificateError("ARQUIVO_VAZIO", 400, "file");
  if (content.length > RECEIPT_MAX_BYTES) throw new CertificateError("ARQUIVO_GRANDE", 413, "file");
  const signature = SIGNATURES[RECEIPT_TYPES[extension]];
  if (!content.subarray(0, signature.length).equals(signature)) throw new CertificateError("TIPO_DE_ARQUIVO", 400, "file");
  // Long names keep the extension.
  return { fileName: name.length > 160 ? `comprovante.${extension}` : name, content };
}

export function sendReceipt(reply, { file_name: name, content }) {
  const extension = extensionOf(name);
  return reply
    .type(RECEIPT_TYPES[extension])
    .header("Content-Disposition", `inline; filename="comprovante.${extension}"`)
    .header("Cache-Control", "private, no-store")
    .header("X-Robots-Tag", "noindex")
    .send(content);
}
