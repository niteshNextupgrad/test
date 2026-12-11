import express from "express";
import {
  getOrders,
  getOrder,
  createOrder,
  updateOrderStatus,
  getMyOrders,
  cancelOrder
} from "../controllers/order.controller.js";
import { protect, admin } from "../middleware/auth.middleware.js";

const router = express.Router();

// Private
router.get("/", protect, getOrders);
router.get("/me", protect, getMyOrders);
router.post("/", protect, createOrder);
router.get("/:id", protect, getOrder);
router.put("/:id/cancel", protect, cancelOrder);
// Sellers must use PATCH /api/seller/orders/:id/status (limited to their own products).
router.put("/:id/status", protect, admin, updateOrderStatus);

export default router;
