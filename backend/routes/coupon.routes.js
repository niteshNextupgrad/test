import express from "express";
import {
  getCoupons,
  getCoupon,
  createCoupon,
  updateCoupon,
  deleteCoupon,
  validateCouponCode
} from "../controllers/coupon.controller.js";
import { protect, admin } from "../middleware/auth.middleware.js";
import { authorizeAdminPermission } from "../middleware/role-permission.middleware.js";
const ADMIN_ROLES = ["admin", "superadmin", "product_manager", "order_manager", "support_staff", "marketing_manager"];
const couponReadPermission = (req, res, next) => ADMIN_ROLES.includes(req.user.role) ? admin(req, res, () => authorizeAdminPermission(req, res, next)) : next();

const router = express.Router();

// Private
router.get("/", protect, couponReadPermission, getCoupons);
router.get("/validate/:code", protect, validateCouponCode);
router.get("/:id", protect, admin, authorizeAdminPermission, getCoupon);
router.post("/", protect, admin, authorizeAdminPermission, createCoupon);
router.put("/:id", protect, admin, authorizeAdminPermission, updateCoupon);
router.delete("/:id", protect, admin, authorizeAdminPermission, deleteCoupon);

export default router;
