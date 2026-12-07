import express from "express";
import {
  getPayments,
  getPayment,
  createPayment,
  verifyRazorpayPayment,
  updatePaymentStatus,
  getMyPayments,
  razorpayWebhook
} from "../controllers/payment.controller.js";
import { protect, admin } from "../middleware/auth.middleware.js";
import { authorizeAdminPermission } from "../middleware/role-permission.middleware.js";

const router = express.Router();

// Public Razorpay webhook, protected by HMAC signature verification.
router.post("/razorpay/webhook", razorpayWebhook);

// Private
router.get("/", protect, admin, authorizeAdminPermission, getPayments);
router.get("/me", protect, getMyPayments);
router.post("/", protect, createPayment);
router.post("/verify", protect, verifyRazorpayPayment);
router.get("/:id", protect, getPayment);
router.put("/:id/status", protect, admin, authorizeAdminPermission, updatePaymentStatus);

export default router;
