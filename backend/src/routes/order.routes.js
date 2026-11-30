import { Router } from "express";
import { createOrder, getMyOrders } from "../controllers/order.controller.js";
import { protect } from "../middlewares/auth.middleware.js";

const router = Router();

router.post("/", protect, createOrder);
router.get("/my", protect, getMyOrders);

export default router;
