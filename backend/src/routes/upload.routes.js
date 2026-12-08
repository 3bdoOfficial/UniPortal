import express from "express";
import fs from "fs/promises";
import path from "path";
import { protect } from "../middlewares/auth.middleware.js";
import { uploadDir } from "../middlewares/upload.middleware.js";
import ServiceRequest from "../models/ServiceRequest.js";

const router = express.Router();

/**
 * GET /uploads/:filename
 * Serves uploaded request attachments & payment receipts only to authenticated
 * staff members or the student who owns the corresponding ServiceRequest.
 */
router.get("/:filename", protect, async (req, res, next) => {
  try {
    const rawName = req.params.filename || "";
    const filename = path.basename(rawName);

    if (!filename || filename !== rawName) {
      return res.status(400).json({
        success: false,
        message: "Invalid filename",
      });
    }

    if (req.user.role === "student") {
      const fileUrl = `/uploads/${filename}`;
      const ownsFile = await ServiceRequest.exists({
        user: req.user._id,
        $or: [{ imageUrl: fileUrl }, { "formResponses.fileUrl": fileUrl }],
      });

      if (!ownsFile) {
        return res.status(403).json({
          success: false,
          message: "You are not authorized to access this file",
        });
      }
    } else if (req.user.role !== "staff") {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to access this file",
      });
    }

    const resolvedDir = path.resolve(uploadDir);
    const filePath = path.resolve(resolvedDir, filename);
    if (!filePath.startsWith(resolvedDir + path.sep)) {
      return res.status(400).json({
        success: false,
        message: "Invalid file path",
      });
    }

    try {
      await fs.access(filePath);
    } catch {
      return res.status(404).json({
        success: false,
        message: "File not found",
      });
    }

    res.setHeader("Cross-Origin-Resource-Policy", "cross-origin");
    return res.sendFile(filePath);
  } catch (error) {
    next(error);
  }
});

export default router;
