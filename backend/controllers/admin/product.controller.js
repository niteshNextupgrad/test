import Product from "../../models/product.model.js";
import Category from "../../models/category.model.js";
import { sendResponse } from "../controllers/auth.controller.js";

// @desc    Get all products
// @route   GET /api/admin/products
// @access  Private/Admin
export const getProducts = async (req, res) => {
  try {
    const products = await Product.find({})
      .select("name price discountedPrice stock seller isActive createdAt")
      .populate("category", "name")
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      count: products.length,
      data: products,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// @desc    Get product stats
// @route   GET /api/admin/products/stats
// @access  Private/Admin
export const getProductStats = async (req, res) => {
  try {
    const totalProducts = await Product.countDocuments();
    const activeProducts = await Product.countDocuments({ isActive: true });
    const inactiveProducts = await Product.countDocuments({ isActive: false });
    const lowStockProducts = await Product.countDocuments({ stock: { $lt: 10 } });

    res.json({
      success: true,
      data: {
        totalProducts,
        activeProducts,
        inactiveProducts,
        lowStockProducts,
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};