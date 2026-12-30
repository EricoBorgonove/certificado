/** The payment receipt sent by the student: the types accepted by the page and by the server. */
export const RECEIPT_TYPES = { pdf: "application/pdf", png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg" };
export const RECEIPT_ACCEPT = Object.keys(RECEIPT_TYPES).map((extension) => `.${extension}`).join(",");
export const RECEIPT_MAX_MB = 10;
export const RECEIPT_MAX_BYTES = RECEIPT_MAX_MB * 1024 * 1024;
