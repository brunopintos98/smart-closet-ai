import type { PixelBox } from "@/lib/catalog/schema";

/**
 * Grows a box by a margin on every side (the model's boxes are approximate
 * and tend to cut edges), clamped to the image.
 */
export function expandBox(
  box: PixelBox,
  image: { width: number; height: number },
  margin = 0.08,
): PixelBox {
  const dx = box.width * margin;
  const dy = box.height * margin;
  const x = Math.max(0, Math.floor(box.x - dx));
  const y = Math.max(0, Math.floor(box.y - dy));
  const right = Math.min(image.width, Math.ceil(box.x + box.width + dx));
  const bottom = Math.min(image.height, Math.ceil(box.y + box.height + dy));
  return { x, y, width: right - x, height: bottom - y };
}

/** Crops a region of a photo on the device and returns it as a JPEG. */
export async function cropImage(source: Blob, box: PixelBox): Promise<Blob> {
  const bitmap = await createImageBitmap(source);
  try {
    const region = expandBox(box, bitmap);
    const canvas = document.createElement("canvas");
    canvas.width = region.width;
    canvas.height = region.height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas not available");
    ctx.drawImage(bitmap, region.x, region.y, region.width, region.height, 0, 0, region.width, region.height);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.85));
    if (!blob) throw new Error("Could not encode crop");
    return blob;
  } finally {
    bitmap.close();
  }
}
