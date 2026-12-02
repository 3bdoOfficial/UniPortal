import express from "express";
import {
  createReview,
  deleteReview,
  getEligibleReviewRequests,
  getReviews,
  updateReview,
} from "../controllers/reviews.controller.js";
import { authorize, protect } from "../middlewares/auth.middleware.js";

const router = express.Router();

// Public read routes
router.get("/", getReviews);

// Student-only write & eligibility routes
router.get("/eligible", protect, authorize("student"), getEligibleReviewRequests);
router.post("/", protect, authorize("student"), createReview);
router.put("/:id", protect, authorize("student"), updateReview);
router.delete("/:id", protect, authorize("student"), deleteReview);

export default router;
