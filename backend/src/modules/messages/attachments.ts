// Express (not tRPC) upload endpoint: multipart/form-data doesn't fit tRPC's
// JSON-only procedures, so file attachments get a conventional REST route
// instead, mounted directly by server.ts alongside the tRPC middleware.
import { Router } from "express";
import multer from "multer";
import { prisma } from "../../lib/prisma.js";
import { uploadAttachment } from "../../lib/s3.js";
import { verifyToken, type AuthenticatedRequest } from "../auth/middleware.js";
import { getSocketServer, conversationRoom } from "../../lib/socket.js";
import {
  assertAllowedMimeType,
  CHAT_ATTACHMENT_MIME_TYPES,
  UnsupportedFileTypeError,
} from "../../lib/fileValidation.js";
import { checkRateLimit } from "../../lib/rateLimit.js";
import { logger } from "../../lib/logger.js";

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 25 * 1024 * 1024 } });

export const attachmentsRouter = Router();

function classifyKind(mimeType: string): "image" | "doc" | "sheet" | "other" {
  if (mimeType.startsWith("image/")) return "image";
  if (mimeType.includes("sheet") || mimeType.includes("excel")) return "sheet";
  if (mimeType === "application/pdf" || mimeType.includes("document")) return "doc";
  return "other";
}

const UPLOAD_RATE_LIMIT = 20;
const UPLOAD_RATE_WINDOW_MS = 60_000;

/**
 * @openapi
 * /messages/{messageId}/attachments:
 *   post:
 *     summary: Upload a file attachment to an existing message
 *     tags: [Attachments]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: messageId
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               file: { type: string, format: binary }
 *     responses:
 *       201:
 *         description: The created attachment.
 *       400:
 *         description: No file uploaded, or the file's sniffed MIME type isn't allowed.
 *       429:
 *         description: Rate limit exceeded (20 uploads/minute per user).
 */
attachmentsRouter.post(
  "/:messageId/attachments",
  verifyToken,
  (req: AuthenticatedRequest, res, next) => {
    const allowed = checkRateLimit(
      `upload:${req.user!.id}`,
      UPLOAD_RATE_LIMIT,
      UPLOAD_RATE_WINDOW_MS,
    );
    if (!allowed) {
      res.status(429).json({ error: "Too many uploads - try again in a minute." });
      return;
    }
    next();
  },
  upload.single("file"),
  async (req: AuthenticatedRequest, res) => {
    if (!req.file) {
      res.status(400).json({ error: "No file uploaded" });
      return;
    }
    const { messageId } = req.params;
    try {
      const mimeType = await assertAllowedMimeType(
        req.file.buffer,
        req.file.mimetype,
        CHAT_ATTACHMENT_MIME_TYPES,
      );

      const { url } = await uploadAttachment({
        buffer: req.file.buffer,
        originalName: req.file.originalname,
        mimeType,
      });

      const attachment = await prisma.attachment.create({
        data: {
          messageId,
          name: req.file.originalname,
          url,
          mimeType,
          size: req.file.size,
          kind: classifyKind(mimeType),
        },
      });

      const message = await prisma.message.findUniqueOrThrow({ where: { id: messageId } });
      getSocketServer()
        .to(conversationRoom(message.conversationId))
        .emit("attachment:new", attachment);

      res.status(201).json(attachment);
    } catch (err) {
      if (err instanceof UnsupportedFileTypeError) {
        res.status(400).json({ error: err.message });
        return;
      }
      logger.error("Attachment upload failed", err);
      res.status(500).json({ error: err instanceof Error ? err.message : "Upload failed" });
    }
  },
);
