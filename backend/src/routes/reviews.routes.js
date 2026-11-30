import express from "express";

import {
  getReviews,
  createReview,
  updateReview,
  deleteReview,
} from "../controllers/reviews.controllers.js";

import { protect } from "../middlewares/auth.middleware.js";

const router = express.Router();

router.get("/", protect, getReviews);
router.post("/", protect, createReview);
router.put("/:id", protect, updateReview);
router.delete("/:id", protect, deleteReview);

export default router;