import Category from "../models/category.model.js";
import Product from "../models/product.model.js";
import { sendResponse } from "../controllers/auth.controller.js";

// Public category list includes a live count of active products in each category.
export const getCategories = async (req, res) => {
  try {
    const [categories, counts] = await Promise.all([
      Category.find({ isActive: true }).sort({ name: 1 }).lean(),
      Product.aggregate([
        { $match: { isActive: true, isAvailable: true } },
        { $group: { _id: "$category", count: { $sum: 1 } } },
      ]),
    ]);
    const countByCategory = new Map(counts.map((item) => [String(item._id), item.count]));
    const result = categories.map((category) => ({
      ...category,
      productCount: countByCategory.get(String(category._id)) || 0,
    })).sort((a, b) => b.productCount - a.productCount || a.name.localeCompare(b.name));
    return sendResponse(res, 200, true, "Categories fetched successfully", result);
  } catch (error) {
    return sendResponse(res, 500, false, error.message);
  }
};

export const getCategory = async (req, res) => {
  try {
    const category = await Category.findById(req.params.id);
    if (!category) return sendResponse(res, 404, false, "Category not found");
    return sendResponse(res, 200, true, "Category fetched successfully", category);
  } catch (error) { return sendResponse(res, 500, false, error.message); }
};

export const createCategory = async (req, res) => {
  try {
    const { name, slug, parent, image, description } = req.body;
    const categoryExists = await Category.findOne({ slug });
    if (categoryExists) return sendResponse(res, 400, false, "Category slug already exists");
    const category = await Category.create({ name, slug, parent, image, description });
    return sendResponse(res, 201, true, "Category created successfully", category);
  } catch (error) { return sendResponse(res, 500, false, error.message); }
};

export const updateCategory = async (req, res) => {
  try {
    const category = await Category.findById(req.params.id);
    if (!category) return sendResponse(res, 404, false, "Category not found");
    const { name, slug, parent, image, description, isActive } = req.body;
    category.name = name || category.name;
    category.slug = slug || category.slug;
    category.parent = parent || category.parent;
    category.image = image || category.image;
    category.description = description || category.description;
    category.isActive = isActive !== undefined ? isActive : category.isActive;
    const updatedCategory = await category.save();
    return sendResponse(res, 200, true, "Category updated successfully", updatedCategory);
  } catch (error) { return sendResponse(res, 500, false, error.message); }
};

export const deleteCategory = async (req, res) => {
  try {
    const category = await Category.findById(req.params.id);
    if (!category) return sendResponse(res, 404, false, "Category not found");
    await category.deleteOne();
    return sendResponse(res, 200, true, "Category deleted successfully");
  } catch (error) { return sendResponse(res, 500, false, error.message); }
};
