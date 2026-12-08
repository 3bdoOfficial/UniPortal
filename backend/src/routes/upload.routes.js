import express from "express";
import fs from "fs/promises";
import path from "path";
import { protect } from "../middlewares/auth.middleware.js";
import { uploadDir } from "../middlewares/upload.middleware.js";
import Announcement from "../models/Announcement.js";
import ServiceRequest from "../models/ServiceRequest.js";

const router = express.Router();

const requireAuthIfPrivateUpload = async (req, res, next) => {
  try {
    const rawName = req.params.filename || "";
    const filename = path.basename(rawName);

    if (!filename || filename !== rawName) {
      return res.status(400).json({
        success: false,
        message: "Invalid filename",
      });
    }

    const fileUrl = `/uploads/${filename}`;
    const isPublicAnnouncementFile = await Announcement.exists({
      imageUrl: fileUrl,
    });

    if (isPublicAnnouncementFile) {
      req.isPublicAnnouncementFile = true;
      return next();
    }

    return protect(req, res, next);
  } catch (error) {
    next(error);
  }
};

/**
 * GET /uploads/:filename
 * Public announcement images are accessible to all visitors.
 * Private request attachments & payment receipts are served only to
 * authenticated staff members or the student who owns the ServiceRequest.
 */
router.get("/:filename", requireAuthIfPrivateUpload, async (req, res, next) => {
  try {
    const filename = path.basename(req.params.filename || "");
    const fileUrl = `/uploads/${filename}`;

    if (!req.isPublicAnnouncementFile) {
      if (req.user.role === "student") {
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
