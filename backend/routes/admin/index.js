import express from "express";
import { admin, protect } from "../middleware/auth.middleware.js";
import {
  getUsers,
  getUser,
  updateUser,
  deleteUser,
  getProducts,
  createProduct,
  updateProduct,
  deleteProduct,
  getProductStats,
  getOrders,
  getOrder,
  updateOrderStatus,
  getOrderStats,
} from "../controllers/admin/product.controller.js";

const router = express.Router();

// @route   GET /api/admin/dashboard
// @desc    Admin dashboard with statistics
// @access  Private/Admin
router.get("/dashboard", (req, res) => {
  res.json({
    success: true,
    message: "Admin dashboard route"
  });
});

// @route   GET /api/admin/users
// @desc    Get all users (admin only)
// @access  Private/Admin
router.get("/users", getUsers);

// @route   GET /api/admin/users/:id
// @desc    Get single user (admin only)
// @access  Private/Admin
router.get("/users/:id", getUser);

// @route   PUT /api/admin/users/:id
// @desc    Update user (admin only)
// @access  Private/Admin
router.put("/users/:id", updateUser);

// @route   DELETE /api/admin/users/:id
// @desc    Delete user (admin only)
// @access  Private/Admin
router.delete("/users/:id", deleteUser);

// @route   GET /api/admin/products
// @desc    Get all products (admin only)
// @access  Private/Admin
router.get("/products", getProducts);

// @route   GET /api/admin/products/stats
// @desc    Get product statistics (admin only)
// @access  Private/Admin
router.get("/products/stats", getProductStats);

// @route   GET /api/admin/orders
// @desc    Get all orders (admin only)
// @access  Private/Admin
router.get("/orders", getOrders);

// @route   GET /api/admin/orders/:id
// @desc    Get single order (admin only)
// @access  Private/Admin
router.get("/orders/:id", getOrder);

// @route   PUT /api/admin/orders/:id/status
// @desc    Update order status (admin only)
// @access  Private/Admin
router.put("/orders/:id/status", updateOrderStatus);

// @route   GET /api/admin/orders/stats
// @desc    Get order statistics (admin only)
// @access  Private/Admin
// router.get("/orders/stats", getOrderStats);

// ... (more routes)

export default router;