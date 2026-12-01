import express from "express";
import {
  cancelRequest,
  createRequest,
  deleteRequest,
  getMyRequests,
  getRequestById,
  updateRequest,
} from "../controllers/request.controller.js";
import { protect } from "../middlewares/auth.middleware.js";

const router = express.Router();

// Submit a new service request (from Cart)
router.post("/", protect, createRequest);

// Get all logged-in user's requests
router.get("/", protect, getMyRequests);

// Get one request by ID
router.get("/:id", protect, getRequestById);

// Update a request
router.put("/:id", protect, updateRequest);

// Cancel a pending request
router.patch("/:id/cancel", protect, cancelRequest);

// Delete a request
router.delete("/:id", protect, deleteRequest);

export default router;