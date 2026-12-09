import express from "express";
import {
  getProducts,
  getProduct,
  getSellerProducts,
} from "../controllers/product.controller.js";
import {
  createProduct,
  updateProduct,
  deleteProduct,
} from "../controllers/admin/product.controller.js";
import { assertOwnProduct } from "../controllers/seller/seller.controller.js";
import { protect, sellerOrAdmin } from "../middleware/auth.middleware.js";

const router = express.Router();
const ADMIN_ROLES = ["admin", "superadmin", "product_manager", "order_manager", "support_staff", "marketing_manager"];
const ownerOrAdmin = (req, res, next) => ADMIN_ROLES.includes(req.user?.role) ? next() : assertOwnProduct(req, res, next);

// Public catalogue
router.get("/", getProducts);
router.get("/seller/me", protect, sellerOrAdmin, getSellerProducts);
router.get("/:id", getProduct);

// Protected seller/admin catalogue operations. Keep these on the same validated
// controller as the dedicated Admin and Seller workspaces so variants stay consistent.
router.post("/", protect, sellerOrAdmin, createProduct);
router.put("/:id", protect, sellerOrAdmin, ownerOrAdmin, updateProduct);
router.delete("/:id", protect, sellerOrAdmin, ownerOrAdmin, deleteProduct);

export default router;
