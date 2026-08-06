import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";
import { randomUUID } from "node:crypto";

const bucket = process.env.AWS_S3_BUCKET;

const s3 = new S3Client({ region: process.env.AWS_REGION ?? "us-east-1" });

export type UploadedFile = {
  buffer: Buffer;
  originalName: string;
  mimeType: string;
};

export async function uploadAttachment(file: UploadedFile): Promise<{ url: string; key: string }> {
  if (!bucket) {
    throw new Error("AWS_S3_BUCKET is not configured");
  }
  const key = `attachments/${randomUUID()}-${file.originalName}`;
  await s3.send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      Body: file.buffer,
      ContentType: file.mimeType,
    }),
  );
  const url = `https://${bucket}.s3.${process.env.AWS_REGION ?? "us-east-1"}.amazonaws.com/${key}`;
  return { url, key };
}
