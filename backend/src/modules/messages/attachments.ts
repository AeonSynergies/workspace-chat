// Express (not tRPC) upload endpoint: multipart/form-data doesn't fit tRPC's
// JSON-only procedures, so file attachments get a conventional REST route
// instead, mounted directly by server.ts alongside the tRPC middleware.
import { Router } from "express";
import multer from "multer";
import { prisma } from "../../lib/prisma.js";
import { uploadAttachment } from "../../lib/s3.js";
import { verifyToken, type AuthenticatedRequest } from "../auth/middleware.js";
import { getSocketServer, conversationRoom } from "../../lib/socket.js";

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 25 * 1024 * 1024 } });

export const attachmentsRouter = Router();

function classifyKind(mimeType: string): "image" | "doc" | "sheet" | "other" {
  if (mimeType.startsWith("image/")) return "image";
  if (mimeType.includes("sheet") || mimeType.includes("excel")) return "sheet";
  if (mimeType === "application/pdf" || mimeType.includes("document")) return "doc";
  return "other";
}

attachmentsRouter.post(
  "/:messageId/attachments",
  verifyToken,
  upload.single("file"),
  async (req: AuthenticatedRequest, res) => {
    if (!req.file) {
      res.status(400).json({ error: "No file uploaded" });
      return;
    }
    const { messageId } = req.params;
    try {
      const { url } = await uploadAttachment({
        buffer: req.file.buffer,
        originalName: req.file.originalname,
        mimeType: req.file.mimetype,
      });

      const attachment = await prisma.attachment.create({
        data: {
          messageId,
          name: req.file.originalname,
          url,
          mimeType: req.file.mimetype,
          size: req.file.size,
          kind: classifyKind(req.file.mimetype),
        },
      });

      const message = await prisma.message.findUniqueOrThrow({ where: { id: messageId } });
      getSocketServer()
        .to(conversationRoom(message.conversationId))
        .emit("attachment:new", attachment);

      res.status(201).json(attachment);
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : "Upload failed" });
    }
  },
);
