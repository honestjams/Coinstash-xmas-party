/**
 * Shrink a phone photo before upload: max 1600px on the long edge, JPEG ~80%.
 * A 5 MB iPhone photo becomes ~250-400 KB, which uploads quickly on venue
 * wifi and keeps us well inside Supabase's free storage.
 * If the browser can't decode the file (e.g. HEIC on desktop Chrome) we
 * upload the original instead.
 */
export async function compressImage(file: File, maxEdge = 1600, quality = 0.8): Promise<{ blob: Blob; ext: string; type: string }> {
  const original = { blob: file as Blob, ext: extFor(file.type), type: file.type || "image/jpeg" };
  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
    const scale = Math.min(1, maxEdge / Math.max(bitmap.width, bitmap.height));
    const w = Math.round(bitmap.width * scale);
    const h = Math.round(bitmap.height * scale);
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) return original;
    ctx.drawImage(bitmap, 0, 0, w, h);
    bitmap.close();
    const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, "image/jpeg", quality));
    if (!blob || blob.size > file.size) return original;
    return { blob, ext: "jpg", type: "image/jpeg" };
  } catch {
    return original;
  }
}

function extFor(type: string) {
  if (type === "image/png") return "png";
  if (type === "image/webp") return "webp";
  if (type === "image/heic") return "heic";
  if (type === "image/heif") return "heif";
  return "jpg";
}
