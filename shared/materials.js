/** Course materials: the file types accepted by the panel and by the server. */
export const MATERIAL_TYPES = {
  pdf: "application/pdf",
  ppt: "application/vnd.ms-powerpoint",
  pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  doc: "application/msword",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  xls: "application/vnd.ms-excel",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  csv: "text/csv; charset=utf-8",
  txt: "text/plain; charset=utf-8",
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  zip: "application/zip",
};
/** Characters of the text of a course. */
export const COURSE_TEXT_MAX = 200_000;

/** Characters of the description of a video, a link or a file. */
export const DESCRIPTION_MAX = 1000;

export const MATERIAL_MAX_MB = 25;
export const MATERIAL_MAX_BYTES = MATERIAL_MAX_MB * 1024 * 1024;

export function extensionOf(fileName) {
  return /\.([a-z0-9]+)$/i.exec(fileName)?.[1].toLowerCase() ?? "";
}
