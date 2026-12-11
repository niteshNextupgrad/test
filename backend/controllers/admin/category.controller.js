import mongoose from "mongoose";
import Category from "../../models/category.model.js";
import Product from "../../models/product.model.js";
import { escapeRegex } from "../../utils/regex.js";

const response = (res, status, success, message, data = null) => res.status(status).json({ success, message, data });
const slugify = (value) => value.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export const getCategories = async (req, res) => {
  try {
    const categories = await Category.find({}).populate("parent", "name").sort({ name: 1 });
    return res.json({ success: true, data: categories, count: categories.length });
  } catch (error) { return response(res, 500, false, error.message); }
};

export const createCategory = async (req, res) => {
  try {
    const name = String(req.body.name || "").trim();
    if (name.length < 2 || name.length > 60) return response(res, 400, false, "Category name must be between 2 and 60 characters");
    const existing = await Category.findOne({ name: { $regex: `^${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, $options: "i" } });
    if (existing) return response(res, 409, false, "Category already exists");
    let parent = null;
    if (req.body.parent) {
      if (!mongoose.isValidObjectId(req.body.parent)) return response(res, 400, false, "Invalid parent category");
      parent = await Category.findById(req.body.parent);
      if (!parent) return response(res, 400, false, "Parent category not found");
    }
    const category = await Category.create({ name, slug: `${slugify(name)}-${Date.now().toString(36)}`, parent: parent?._id || null, description: String(req.body.description || "").trim(), image: String(req.body.image || "").trim(), isActive: req.body.isActive !== false });
    return response(res, 201, true, "Category created successfully", category);
  } catch (error) { return response(res, error.code === 11000 ? 409 : 500, false, error.code === 11000 ? "Category already exists" : error.message); }
};

export const updateCategory = async (req, res) => {
  try {
    const category = await Category.findById(req.params.id);
    if (!category) return response(res, 404, false, "Category not found");
    const name = String(req.body.name || "").trim();
    if (name.length < 2 || name.length > 60) return response(res, 400, false, "Category name must be between 2 and 60 characters");
    if (req.body.parent && String(req.body.parent) === String(category._id)) return response(res, 400, false, "A category cannot be its own parent");
    let parent = null;
    if (req.body.parent) {
      if (!mongoose.isValidObjectId(req.body.parent)) return response(res, 400, false, "Invalid parent category");
      parent = await Category.findById(req.body.parent);
      if (!parent) return response(res, 400, false, "Parent category not found");
      let ancestor = parent;
      while (ancestor?.parent) {
        if (String(ancestor.parent) === String(category._id)) return response(res, 400, false, "This parent would create a circular category hierarchy");
        ancestor = await Category.findById(ancestor.parent).select("parent");
      }
    }
    const duplicate = await Category.findOne({ name: { $regex: `^${escapeRegex(name)}$`, $options: "i" }, _id: { $ne: category._id } });
    if (duplicate) return response(res, 409, false, "Category name already exists");
    category.name = name; category.slug = slugify(name); category.parent = parent?._id || null;
    category.description = String(req.body.description || "").trim(); category.image = String(req.body.image || "").trim(); category.isActive = req.body.isActive !== false;
    await category.save();
    return response(res, 200, true, "Category updated successfully", category);
  } catch (error) { return response(res, 500, false, error.message); }
};

export const deleteCategory = async (req, res) => {
  try {
    const category = await Category.findById(req.params.id);
    if (!category) return response(res, 404, false, "Category not found");
    const [subcategories, products] = await Promise.all([Category.countDocuments({ parent: category._id }), Product.countDocuments({ category: category._id })]);
    if (subcategories || products) return response(res, 409, false, "Cannot delete a category that still has subcategories or products");
    await category.deleteOne();
    return response(res, 200, true, "Category deleted successfully");
  } catch (error) { return response(res, 500, false, error.message); }
};
