import express from "express";
import {
  createService,
  deleteService,
  getManageServiceById,
  getManageServiceSuggestions,
  getManageServices,
  getPublicServiceById,
  getPublicServices,
  getServiceSuggestions,
  updateService,
  updateServiceFields,
  updateServiceStatus,
} from "../controllers/service.controller.js";
import { authorize, protect } from "../middlewares/auth.middleware.js";

const router = express.Router();

// Staff-only routes (registered before /:id and /manage/:id so static paths match first)
router.get(
  "/manage/suggestions",
  protect,
  authorize("staff"),
  getManageServiceSuggestions,
);
router.get("/manage", protect, authorize("staff"), getManageServices);
router.get("/manage/:id", protect, authorize("staff"), getManageServiceById);

// Public routes: suggestions & available (active) services for all users
router.get("/suggestions", getServiceSuggestions);
router.get("/", getPublicServices);
router.get("/:id", getPublicServiceById);

// Staff-only write routes
router.post("/", protect, authorize("staff"), createService);
router.put("/:id", protect, authorize("staff"), updateService);
router.put("/:id/fields", protect, authorize("staff"), updateServiceFields);
router.patch("/:id/status", protect, authorize("staff"), updateServiceStatus);
router.delete("/:id", protect, authorize("staff"), deleteService);

export default router;
