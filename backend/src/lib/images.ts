import { randomUUID } from "node:crypto";
import { S3Client } from "@aws-sdk/client-s3";
import { createPresignedPost } from "@aws-sdk/s3-presigned-post";
import { badRequest } from "./errors.ts";

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
export const UPLOAD_EXPIRES_SECONDS = 300;

const CONTENT_TYPE_EXTENSIONS = new Map<string, string>([
  ["image/jpeg", "jpg"],
  ["image/png", "png"],
  ["image/webp", "webp"],
  ["image/avif", "avif"],
  ["image/gif", "gif"],
]);

export const ALLOWED_IMAGE_TYPES = [...CONTENT_TYPE_EXTENSIONS.keys()];

export interface UploadInput {
  filename: string;
  contentType: string;
  size: number;
}

export interface UploadSlot {
  url: string;
  fields: Record<string, string>;
  key: string;
  publicUrl: string;
  maxBytes: number;
  expiresIn: number;
}

const s3 = new S3Client({});

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} environment variable is not set`);
  return value;
}

export function imageCdnUrl(): string {
  return requireEnv("IMAGE_CDN_URL").replace(/\/+$/, "");
}

export function imageCdnOrigin(): string {
  return new URL(imageCdnUrl()).origin;
}

export function parseUploadInput(raw: unknown): UploadInput {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
    throw badRequest("Request body must be a JSON object");
  }

  const body = raw as Record<string, unknown>;
  const filename = typeof body.filename === "string" ? body.filename.trim() : "";
  if (!filename) throw badRequest("filename is required");
  if (filename.length > 200) throw badRequest("filename must be 200 characters or fewer");

  const contentType = typeof body.contentType === "string" ? body.contentType : "";
  if (!CONTENT_TYPE_EXTENSIONS.has(contentType)) {
    throw badRequest("contentType must be image/jpeg, image/png, image/webp, image/avif, or image/gif");
  }

  const size = body.size;
  if (typeof size !== "number" || !Number.isInteger(size) || size < 1) {
    throw badRequest("size must be a positive integer");
  }
  if (size > MAX_IMAGE_BYTES) {
    throw badRequest(`Images must be ${MAX_IMAGE_BYTES / (1024 * 1024)} MB or smaller`);
  }

  return { filename, contentType, size };
}

export function imageKey(userId: string, contentType: string): string {
  const extension = CONTENT_TYPE_EXTENSIONS.get(contentType);
  if (!extension) throw badRequest("Unsupported image type");

  // The key is namespaced by author so an upload URL cannot write elsewhere.
  return `images/${userId}/${new Date().getUTCFullYear()}/${randomUUID()}.${extension}`;
}

export type UploadCondition =
  | ["eq", string, string]
  | ["content-length-range", number, number];

export function uploadConditions(key: string, contentType: string): UploadCondition[] {
  return [
    ["eq", "$key", key],
    ["eq", "$Content-Type", contentType],
    ["content-length-range", 1, MAX_IMAGE_BYTES],
  ];
}

export async function createUpload(userId: string, input: UploadInput): Promise<UploadSlot> {
  const bucket = requireEnv("IMAGES_BUCKET");
  const cdn = imageCdnUrl();
  const key = imageKey(userId, input.contentType);

  const { url, fields } = await createPresignedPost(s3, {
    Bucket: bucket,
    Key: key,
    Conditions: uploadConditions(key, input.contentType),
    Fields: { "Content-Type": input.contentType },
    Expires: UPLOAD_EXPIRES_SECONDS,
  });

  return {
    url,
    fields: fields as Record<string, string>,
    key,
    publicUrl: `${cdn}/${key}`,
    maxBytes: MAX_IMAGE_BYTES,
    expiresIn: UPLOAD_EXPIRES_SECONDS,
  };
}
