import { IMAGE_MAX_BYTES, IMAGE_MAX_MB } from "../../shared/images";

// Twice the width of the text, for sharp screens.
const MAX_WIDTH = 1600;
const MAX_HEIGHT = 3200;

/** A photo of the phone is far larger than the page: it is reduced here, before being sent. */
async function reduce(file) {
  // The canvas would keep only the first picture of an animation.
  if (file.type === "image/gif") return file;
  const image = await createImageBitmap(file);
  const scale = Math.min(1, MAX_WIDTH / image.width, MAX_HEIGHT / image.height);
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(image.width * scale));
  canvas.height = Math.max(1, Math.round(image.height * scale));
  const context = canvas.getContext("2d");
  context.imageSmoothingQuality = "high";
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  const reduced = await new Promise((resolve) => canvas.toBlob(resolve, "image/webp", 0.88));
  const usable = ["image/png", "image/jpeg", "image/webp"].includes(file.type) && scale === 1;
  return !reduced || (usable && file.size <= reduced.size) ? file : reduced;
}

/** Sends an image of a text. Resolves to { url } or { message }, as the editor expects. */
export async function uploadTextImage(api, file) {
  const image = await reduce(file).catch(() => null);
  if (!image) return { message: "Não consegui abrir esta imagem. Use PNG, JPG, WebP ou GIF." };
  if (image.size > IMAGE_MAX_BYTES) return { message: `A imagem passa de ${IMAGE_MAX_MB} MB.` };
  const result = await api("imagens", { method: "POST", file: image });
  return result.ok ? { url: result.data.url } : { message: result.message };
}
