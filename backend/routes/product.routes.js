import express from "express";
import {
  getProducts,
  getProduct,
  createProduct,
  updateProduct,
  deleteProduct,
  getSellerProducts
} from "../controllers/product.controller.js";
import { protect, admin, sellerOrAdmin } from "../middleware/auth.middleware.js";

const router = express.Router();

// Public
router.get("/", getProducts);
router.get("/:id", getProduct);

// Seller/Admin
router.post("/", protect, sellerOrAdmin, createProduct);
router.put("/:id", protect, sellerOrAdmin, updateProduct);
router.delete("/:id", protect, sellerOrAdmin, deleteProduct);
router.get("/seller/me", protect, sellerOrAdmin, getSellerProducts);

export default router;
