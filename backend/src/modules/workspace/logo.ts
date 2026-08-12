// Express (not tRPC) upload endpoint, mirroring messages/attachments.ts and
// members/avatar.ts — multipart/form-data doesn't fit tRPC's JSON-only procedures.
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

export const logoRouter = Router();

/**
 * @openapi
 * /workspace/{workspaceId}/logo:
 *   post:
 *     summary: Upload a workspace's logo image
 *     tags: [Attachments]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: workspaceId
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
 *       200:
 *         description: The updated workspace (id, logoUrl).
 *       400:
 *         description: No file uploaded, or an unsupported image type.
 */
logoRouter.post(
  "/:workspaceId/logo",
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
      const workspace = await prisma.workspace.update({
        where: { id: req.params.workspaceId },
        data: { logoUrl: url },
        select: { id: true, logoUrl: true },
      });
      res.status(200).json(workspace);
    } catch (err) {
      if (err instanceof UnsupportedFileTypeError) {
        res.status(400).json({ error: err.message });
        return;
      }
      res.status(500).json({ error: err instanceof Error ? err.message : "Upload failed" });
    }
  },
);
