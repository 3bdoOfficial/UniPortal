import express from "express";
import {
  cancelRequest,
  createRequest,
  deleteRequest,
  getManageRequestById,
  getManageRequests,
  getMyRequests,
  getRequestById,
  updateRequest,
  updateRequestStatusByStaff,
} from "../controllers/request.controller.js";
import { authorize, protect } from "../middlewares/auth.middleware.js";
import { uploadRequestFiles } from "../middlewares/upload.middleware.js";

const router = express.Router();

// Staff routes (registered before /:id so "/manage" matches first)
router.get("/manage", protect, authorize("staff"), getManageRequests);
router.get("/manage/:id", protect, authorize("staff"), getManageRequestById);
router.patch(
  "/manage/:id/status",
  protect,
  authorize("staff"),
  updateRequestStatusByStaff,
);

// Student routes
router.post(
  "/",
  protect,
  authorize("student"),
  uploadRequestFiles,
  createRequest,
);
router.get("/", protect, authorize("student"), getMyRequests);
router.get("/:id", protect, authorize("student"), getRequestById);
router.put(
  "/:id",
  protect,
  authorize("student"),
  uploadRequestFiles,
  updateRequest,
);
router.patch("/:id/cancel", protect, authorize("student"), cancelRequest);
router.delete("/:id", protect, authorize("student"), deleteRequest);

export default router;
