import { fileTypeFromBuffer } from "file-type";

export const IMAGE_MIME_TYPES: ReadonlySet<string> = new Set([
  "image/jpeg",
  "image/png",
  "image/gif",
  "image/webp",
]);

export const CHAT_ATTACHMENT_MIME_TYPES: ReadonlySet<string> = new Set([
  ...IMAGE_MIME_TYPES,
  "video/mp4",
  "audio/mpeg",
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "text/plain",
  "text/csv",
]);

export class UnsupportedFileTypeError extends Error {}

// Detects the actual MIME type from the file's magic bytes rather than
// trusting the Content-Type a multipart field declared (or a filename
// extension) - both are just strings the client chose and are trivially
// spoofable. Formats file-type can't sniff a binary signature for (plain
// text, CSV) fall back to the declared type, since there's nothing to
// detect against.
export async function sniffMimeType(buffer: Buffer, declaredMimeType: string): Promise<string> {
  const detected = await fileTypeFromBuffer(buffer);
  return detected?.mime ?? declaredMimeType;
}

export async function assertAllowedMimeType(
  buffer: Buffer,
  declaredMimeType: string,
  allowed: ReadonlySet<string>,
): Promise<string> {
  const mimeType = await sniffMimeType(buffer, declaredMimeType);
  if (!allowed.has(mimeType)) {
    throw new UnsupportedFileTypeError(`Unsupported file type: ${mimeType}`);
  }
  return mimeType;
}
