// Express (not tRPC) upload endpoint, mirroring messages/attachments.ts and
// members/avatar.ts — multipart/form-data doesn't fit tRPC's JSON-only procedures.
import { Router } from "express";
import multer from "multer";
import { prisma } from "../../lib/prisma.js";
import { uploadFile } from "../../lib/storage.js";
import { verifyToken, type AuthenticatedRequest } from "../auth/middleware.js";

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024 } });

export const logoRouter = Router();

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
      const { url } = await uploadFile(req.file.buffer, req.file.originalname, req.file.mimetype);
      const workspace = await prisma.workspace.update({
        where: { id: req.params.workspaceId },
        data: { logoUrl: url },
        select: { id: true, logoUrl: true },
      });
      res.status(200).json(workspace);
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : "Upload failed" });
    }
  },
);
