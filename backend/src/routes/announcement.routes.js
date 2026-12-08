import express from "express";
import {
  createAnnouncement,
  deleteAnnouncement,
  getAnnouncementById,
  getAnnouncements,
  getAnnouncementSuggestions,
  updateAnnouncement,
} from "../controllers/announcement.controller.js";
import { authorize, protect } from "../middlewares/auth.middleware.js";
import { uploadAnnouncementImage } from "../middlewares/upload.middleware.js";

const router = express.Router();

// Public routes (register /suggestions before /:id)
router.get("/suggestions", getAnnouncementSuggestions);
router.get("/", getAnnouncements);
router.get("/:id", getAnnouncementById);

// Staff-only write routes
router.post(
  "/",
  protect,
  authorize("staff"),
  uploadAnnouncementImage,
  createAnnouncement,
);
router.put(
  "/:id",
  protect,
  authorize("staff"),
  uploadAnnouncementImage,
  updateAnnouncement,
);
router.delete("/:id", protect, authorize("staff"), deleteAnnouncement);

export default router;
