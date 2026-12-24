const MAX_WIDTH = 900;

function context(width, height) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  return canvas.getContext("2d", { willReadFrequently: true });
}

/**
 * Turns a photo of a signature on white paper into white ink on a
 * transparent background, cropped, for the dark certificate. Each pixel is
 * compared with the paper around it, so a shadow on the photo does not
 * become ink. Resolves to the PNG in base64, or null when there is no ink.
 */
export async function signatureFromPhoto(file) {
  const photo = await createImageBitmap(file);
  const scale = Math.min(1, MAX_WIDTH / photo.width, MAX_WIDTH / photo.height);
  const width = Math.max(1, Math.round(photo.width * scale));
  const height = Math.max(1, Math.round(photo.height * scale));

  const image = context(width, height);
  image.fillStyle = "#fff";
  image.fillRect(0, 0, width, height);
  image.drawImage(photo, 0, 0, width, height);

  // The paper: the same photo reduced to a few pixels and enlarged again.
  const small = context(Math.max(2, Math.round(width / 60)), Math.max(2, Math.round(height / 60)));
  small.imageSmoothingQuality = "high";
  small.drawImage(image.canvas, 0, 0, small.canvas.width, small.canvas.height);
  const paper = context(width, height);
  paper.imageSmoothingQuality = "high";
  paper.drawImage(small.canvas, 0, 0, width, height);

  const pixels = image.getImageData(0, 0, width, height);
  const paperPixels = paper.getImageData(0, 0, width, height).data;
  const { data } = pixels;
  const light = (source, i) => 0.3 * source[i] + 0.59 * source[i + 1] + 0.11 * source[i + 2];
  let [left, top, right, bottom] = [width, height, -1, -1];
  for (let i = 0; i < data.length; i += 4) {
    const around = light(paperPixels, i);
    const ink = Math.min(1, Math.max(0, (around * 0.86 - light(data, i)) / (around * 0.35 + 1)));
    data[i] = data[i + 1] = data[i + 2] = 255;
    data[i + 3] = Math.round(ink * 255);
    if (ink > 0.4) {
      const x = (i / 4) % width;
      const y = Math.floor(i / 4 / width);
      left = Math.min(left, x);
      right = Math.max(right, x);
      top = Math.min(top, y);
      bottom = Math.max(bottom, y);
    }
  }
  if (right < 0) return null;

  const cropped = context(right - left + 1, bottom - top + 1);
  cropped.putImageData(pixels, -left, -top);
  return cropped.canvas.toDataURL("image/png").split(",")[1];
}
