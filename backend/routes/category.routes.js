import express from "express";
import {
  getCategories,
  getCategory,
  createCategory,
  updateCategory,
  deleteCategory
} from "../controllers/category.controller.js";
import { protect, admin, sellerOrAdmin } from "../middleware/auth.middleware.js";

const router = express.Router();

// Public
router.get("/", getCategories);
router.get("/:id", getCategory);

// Admin/Seller
router.post("/", protect, sellerOrAdmin, createCategory);
router.put("/:id", protect, sellerOrAdmin, updateCategory);
router.delete("/:id", protect, admin, deleteCategory);

export default router;
