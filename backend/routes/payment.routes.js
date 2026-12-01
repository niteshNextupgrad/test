import express from "express";
import {
  getPayments,
  getPayment,
  createPayment,
  updatePaymentStatus,
  getMyPayments
} from "../controllers/payment.controller.js";
import { protect, admin } from "../middleware/auth.middleware.js";

const router = express.Router();

// Private
router.get("/", protect, getPayments);
router.get("/me", protect, getMyPayments);
router.post("/", protect, createPayment);
router.get("/:id", protect, getPayment);
router.put("/:id/status", protect, admin, updatePaymentStatus);

export default router;
