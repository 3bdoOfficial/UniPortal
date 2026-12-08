import express from "express";

import {
  register,
  login,
  logout,
  getProfile,
  updateProfile,
  updateProfileAvatar,
  deleteProfileAvatar,
} from "../controllers/auth.controller.js";

import { protect } from "../middlewares/auth.middleware.js";
import { createRateLimiter } from "../middlewares/rateLimit.middleware.js";
import { uploadProfileAvatar } from "../middlewares/upload.middleware.js";

const router = express.Router();

const loginLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: "Too many login attempts. Please wait 15 minutes and try again.",
});

const registerLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 15,
  message: "Too many registration attempts. Please try again later.",
});

router.post("/register", registerLimiter, register);
router.post("/login", loginLimiter, login);
router.post("/logout", protect, logout);
router.get("/profile", protect, getProfile);
router.put("/profile", protect, updateProfile);
router.put("/profile/avatar", protect, uploadProfileAvatar, updateProfileAvatar);
router.delete("/profile/avatar", protect, deleteProfileAvatar);

export default router;
