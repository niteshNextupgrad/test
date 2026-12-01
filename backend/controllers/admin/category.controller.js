import Category from "../../models/category.model.js";
import { sendResponse } from "../controllers/auth.controller.js";

// @desc    Get all categories
// @route   GET /api/admin/categories
// @access  Private/Admin
export const getCategories = async (req, res) => {
  try {
    const categories = await Category.find({})
      .select("name slug parent isActive createdAt")
      .sort({ name: 1 });

    res.json({
      success: true,
      count: categories.length,
      data: categories,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// @desc    Create category
// @route   POST /api/admin/categories
// @access  Private/Admin
export const createCategory = async (req, res) => {
  try {
    const { name, parent } = req.body;

    // Validate parent doesn't create circular reference
    if (parent) {
      const parentCategory = await Category.findById(parent);
      if (!parentCategory) {
        return res.status(400).json({
          success: false,
          message: "Parent category not found",
        });
      }
    }

    const existingCategory = await Category.findOne({ name });
    if (existingCategory) {
      return res.status(400).json({
        success: false,
        message: "Category name already exists",
      });
    }

    const category = await Category.create({
      name,
      slug: name.toLowerCase().replace(/\s+/g, "-"),
      parent,
    });

    res.json({
      success: true,
      data: category,
      message: "Category created successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// @desc    Update category
// @route   PUT /api/admin/categories/:id
// @access  Private/Admin
export const updateCategory = async (req, res) => {
  try {
    const { name, parent } = req.body;

    const category = await Category.findByIdAndUpdate(
      req.params.id,
      { name, slug: name.toLowerCase().replace(/\s+/g, "-"), parent },
      { new: true, runValidators: true }
    );

    res.json({
      success: true,
      data: category,
      message: "Category updated successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// @desc    Delete category
// @route   DELETE /api/admin/categories/:id
// @access  Private/Admin
export const deleteCategory = async (req, res) => {
  try {
    // Check if category has subcategories or products
    const subcategories = await Category.countDocuments({ parent: req.params.id });
    const products = await Product.countDocuments({ category: req.params.id });

    if (subcategories > 0 || products > 0) {
      return res.status(400).json({
        success: false,
        message: "Cannot delete category that has subcategories or products",
      });
    }

    await Category.findByIdAndDelete(req.params.id);

    res.json({
      success: true,
      message: "Category deleted successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};