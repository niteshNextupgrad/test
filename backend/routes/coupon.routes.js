import express from "express";
import {
  getCoupons,
  getCoupon,
  createCoupon,
  updateCoupon,
  deleteCoupon,
  validateCoupon
} from "../controllers/coupon.controller.js";
import { protect, admin } from "../middleware/auth.middleware.js";

const router = express.Router();

// Private
router.get("/", protect, getCoupons);
router.get("/validate/:code", protect, validateCoupon);
router.get("/:id", protect, admin, getCoupon);
router.post("/", protect, admin, createCoupon);
router.put("/:id", protect, admin, updateCoupon);
router.delete("/:id", protect, admin, deleteCoupon);

export default router;
