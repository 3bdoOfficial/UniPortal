import express from "express";

import {
  getReviews,
  createReview,
  updateReview,
  deleteReview,
} from "../controllers/reviews.controller.js";

import { authorize, protect } from "../middlewares/auth.middleware.js";

const router = express.Router();

router.use(protect, authorize("student"));

router.get("/", getReviews);
router.post("/", createReview);
router.put("/:id", updateReview);
router.delete("/:id", deleteReview);

export default router;
