// Express (not tRPC) upload endpoint, mirroring messages/attachments.ts —
// multipart/form-data doesn't fit tRPC's JSON-only procedures.
import { Router } from "express";
import multer from "multer";
import { prisma } from "../../lib/prisma.js";
import { uploadFile } from "../../lib/storage.js";
import { verifyToken, type AuthenticatedRequest } from "../auth/middleware.js";
import {
  assertAllowedMimeType,
  IMAGE_MIME_TYPES,
  UnsupportedFileTypeError,
} from "../../lib/fileValidation.js";

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024 } });

export const avatarRouter = Router();

/**
 * @openapi
 * /members/avatar:
 *   post:
 *     summary: Upload the current user's avatar image
 *     tags: [Attachments]
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               file: { type: string, format: binary }
 *     responses:
 *       200:
 *         description: The updated user (id, avatarUrl).
 *       400:
 *         description: No file uploaded, or an unsupported image type.
 */
avatarRouter.post(
  "/avatar",
  verifyToken,
  upload.single("file"),
  async (req: AuthenticatedRequest, res) => {
    if (!req.file) {
      res.status(400).json({ error: "No file uploaded" });
      return;
    }
    try {
      const mimeType = await assertAllowedMimeType(
        req.file.buffer,
        req.file.mimetype,
        IMAGE_MIME_TYPES,
      );
      const { url } = await uploadFile(req.file.buffer, req.file.originalname, mimeType);
      const user = await prisma.user.update({
        where: { id: req.user!.id },
        data: { avatarUrl: url },
        select: { id: true, avatarUrl: true },
      });
      res.status(200).json(user);
    } catch (err) {
      if (err instanceof UnsupportedFileTypeError) {
        res.status(400).json({ error: err.message });
        return;
      }
      res.status(500).json({ error: err instanceof Error ? err.message : "Upload failed" });
    }
  },
);
