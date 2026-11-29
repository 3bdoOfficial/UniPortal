import express from "express";
import { createStaff } from "../controllers/admin.controller.js";
import { protect, authorize } from "../middlewares/auth.middleware.js";

const router = express.Router();

router.post("/staff", protect, authorize("admin"), createStaff);

export default router;
