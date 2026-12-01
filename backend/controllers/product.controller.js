import Product from "../models/product.model.js";
import Category from "../models/category.model.js";
import { sendResponse } from "../controllers/auth.controller.js";

//Get all products with filtering & pagination
export const getProducts = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;

    const { category, brand, minPrice, maxPrice, search, isActive } = req.query;

    const query = {};

    if (category) query.category = category;
    if (brand) query.brand = { $regex: brand, $options: "i" };
    if (minPrice || maxPrice) {
      query.price = {};
      if (minPrice) query.price.$gte = parseFloat(minPrice);
      if (maxPrice) query.price.$lte = parseFloat(maxPrice);
    }
    if (search) {
      query.$text = { $search: search };
    }
    if (isActive !== undefined) {
      query.isActive = isActive === "true";
    } else {
      query.isActive = true;
    }

    const products = await Product.find(query)
      .populate("category", "name slug")
      .populate("seller", "name email role")
      .skip(skip)
      .limit(limit)
      .sort({ createdAt: -1 });

    const total = await Product.countDocuments(query);

    return sendResponse(res, 200, true, "Products fetched successfully", {
      products,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      total
    });
  } catch (error) {
    return sendResponse(res, 500, false, error.message);
  }
};

//Get single product
export const getProduct = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id)
      .populate("category", "name slug")
      .populate("seller", "name email role");

    if (!product) {
      return sendResponse(res, 404, false, "Product not found");
    }

    return sendResponse(res, 200, true, "Product fetched successfully", product);
  } catch (error) {
    return sendResponse(res, 500, false, error.message);
  }
};

//Create product (Seller/Admin only)
export const createProduct = async (req, res) => {
  try {
    const {
      name, slug, description, brand, category, images,
      price, discountedPrice, stock, variants, specifications,
      tags, isAvailable
    } = req.body;

    const productExists = await Product.findOne({ slug });
    if (productExists) {
      return sendResponse(res, 400, false, "Product slug already exists");
    }

    // Verify category exists
    const categoryExists = await Category.findById(category);
    if (!categoryExists) {
      return sendResponse(res, 400, false, "Invalid category");
    }

    const product = await Product.create({
      name,
      slug,
      description,
      brand,
      category,
      images: images || [],
      price,
      discountedPrice,
      stock,
      variants: variants || [],
      specifications: specifications || [],
      seller: req.user.id,
      isAvailable: isAvailable !== undefined ? isAvailable : true,
      tags: tags || []
    });

    return sendResponse(res, 201, true, "Product created successfully", product);
  } catch (error) {
    return sendResponse(res, 500, false, error.message);
  }
};

//Update product
export const updateProduct = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      return sendResponse(res, 404, false, "Product not found");
    }

    // Check ownership (seller can only update their own products)
    if (product.seller.toString() !== req.user.id && req.user.role !== "admin") {
      return sendResponse(res, 403, false, "Not authorized to update this product");
    }

    // Prevent changing seller field
    const { seller, ...updateData } = req.body;

    // If category is being changed, verify it exists
    if (updateData.category) {
      const categoryExists = await Category.findById(updateData.category);
      if (!categoryExists) {
        return sendResponse(res, 400, false, "Invalid category");
      }
    }

    const updatedProduct = await Product.findByIdAndUpdate(
      req.params.id,
      updateData,  // FIXED: Was req.body
      { new: true, runValidators: true }
    ).populate("category", "name slug").populate("seller", "name email role");

    return sendResponse(res, 200, true, "Product updated successfully", updatedProduct);
  } catch (error) {
    return sendResponse(res, 500, false, error.message);
  }
};

//Delete product
export const deleteProduct = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      return sendResponse(res, 404, false, "Product not found");
    }

    if (product.seller.toString() !== req.user.id && req.user.role !== "admin") {
      return sendResponse(res, 403, false, "Not authorized to delete this product");
    }

    await product.deleteOne();
    return sendResponse(res, 200, true, "Product deleted successfully");
  } catch (error) {
    return sendResponse(res, 500, false, error.message);
  }
};

//Get products by seller
export const getSellerProducts = async (req, res) => {
  try {
    const products = await Product.find({ seller: req.user.id, isActive: true })
      .populate("category", "name slug")
      .sort({ createdAt: -1 });

    return sendResponse(res, 200, true, "Seller products fetched successfully", products);
  } catch (error) {
    return sendResponse(res, 500, false, error.message);
  }
};
