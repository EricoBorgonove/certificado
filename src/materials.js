import { extensionOf } from "../shared/materials";
import { youtubeEmbedUrl } from "../shared/video";

/** "video", "text", "pdf", "image", "file" or "link", which is how the student's page shows it. */
export function materialKind({ isText, url, fileName }) {
  if (isText) return "text";
  if (url) return youtubeEmbedUrl(url) ? "video" : "link";
  const extension = extensionOf(fileName);
  if (extension === "pdf") return "pdf";
  return ["png", "jpg", "jpeg"].includes(extension) ? "image" : "file";
}

export const itemUrl = (courseId, item) => `/aluno/cursos/${courseId}/materiais/${item.id}`;

export const itemsOf = (sections) => sections.flatMap((section) => section.items);
