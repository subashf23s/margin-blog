import type { UploadSlot } from "./types";

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

export const ACCEPTED_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
  "image/gif",
] as const;

export const IMAGE_ACCEPT = ACCEPTED_IMAGE_TYPES.join(",");

export function imageValidationError(file: File): string | null {
  if (!ACCEPTED_IMAGE_TYPES.includes(file.type as (typeof ACCEPTED_IMAGE_TYPES)[number])) {
    return "Use a JPEG, PNG, WebP, AVIF, or GIF image.";
  }
  if (file.size < 1) return "That image is empty.";
  if (file.size > MAX_IMAGE_BYTES) return "Images must be 5 MB or smaller.";
  return null;
}

async function readError(response: Response): Promise<string> {
  try {
    const body = (await response.json()) as { error?: string; message?: string };
    return body.error || body.message || `Upload failed with status ${response.status}`;
  } catch {
    return `Upload failed with status ${response.status}`;
  }
}

/**
 * Ask our API for a presigned S3 POST, then send the file straight to S3.
 * Image bytes never pass through the Next.js server or the Lambda.
 */
export async function uploadImage(file: File): Promise<string> {
  const invalid = imageValidationError(file);
  if (invalid) throw new Error(invalid);

  const slotResponse = await fetch("/api/uploads", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      filename: file.name,
      contentType: file.type,
      size: file.size,
    }),
  });

  if (!slotResponse.ok) throw new Error(await readError(slotResponse));

  const { upload } = (await slotResponse.json()) as { upload: UploadSlot };
  const form = new FormData();

  for (const [name, value] of Object.entries(upload.fields)) {
    form.append(name, value);
  }
  // The file field must be appended last for S3 presigned POST.
  form.append("file", file);

  const putResponse = await fetch(upload.url, { method: "POST", body: form });
  if (!putResponse.ok) {
    throw new Error(`Image upload failed with status ${putResponse.status}.`);
  }

  return upload.publicUrl;
}
