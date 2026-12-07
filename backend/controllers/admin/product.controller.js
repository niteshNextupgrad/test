import mongoose from "mongoose";
import Product from "../../models/product.model.js";
import Category from "../../models/category.model.js";

const slugify = (value) => value.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const send = (res, status, success, message, data = null) => res.status(status).json({ success, message, data });

const validateProduct = (body) => {
  const { name, description, brand, category, price, stock, images } = body;
  if (!name || name.trim().length < 2) return "Product name must contain at least 2 characters";
  if (!description || description.trim().length < 10) return "Description must contain at least 10 characters";
  if (!brand || !brand.trim()) return "Brand is required";
  if (!mongoose.isValidObjectId(category)) return "Select a valid category";
  if (!Number.isFinite(Number(price)) || Number(price) <= 0) return "Price must be greater than zero";
  if (!Number.isInteger(Number(stock)) || Number(stock) < 0) return "Stock must be a non-negative whole number";
  if (!Array.isArray(images) || images.length < 1 || images.some((url) => typeof url !== "string" || !/^https?:\/\//i.test(url))) return "At least one valid HTTP(S) product image URL is required";
  if (body.discountedPrice !== undefined && body.discountedPrice !== "" && (!Number.isFinite(Number(body.discountedPrice)) || Number(body.discountedPrice) < 0 || Number(body.discountedPrice) >= Number(price))) return "Discounted price must be less than regular price";
  if (body.variants?.[0]?.sku && String(body.variants[0].sku).trim().length > 50) return "SKU must be 50 characters or less";
  return null;
};

const makeUniqueSlug = async (name, excludeId = null) => {
  const base = slugify(name) || `product-${Date.now()}`;
  let slug = base;
  let suffix = 1;
  while (await Product.exists({ slug, ...(excludeId ? { _id: { $ne: excludeId } } : {}) })) {
    slug = `${base}-${suffix++}`;
  }
  return slug;
};

export const getProducts = async (req, res) => {
  try {
    const { search = "", category = "", status = "", page = 1, limit = 100 } = req.query;
    const filter = {};
    if (category && mongoose.isValidObjectId(category)) filter.category = category;
    if (status === "active") filter.isActive = true;
    if (status === "inactive") filter.isActive = false;
    if (search.trim()) filter.$or = [
      { name: { $regex: search.trim(), $options: "i" } },
      { brand: { $regex: search.trim(), $options: "i" } },
      { slug: { $regex: search.trim(), $options: "i" } },
    ];
    const safePage = Math.max(1, Number(page) || 1);
    const safeLimit = Math.min(100, Math.max(1, Number(limit) || 100));
    const [products, total] = await Promise.all([
      Product.find(filter).populate("category", "name").sort({ createdAt: -1 }).skip((safePage - 1) * safeLimit).limit(safeLimit),
      Product.countDocuments(filter),
    ]);
    return res.json({ success: true, data: products, total, page: safePage, pages: Math.ceil(total / safeLimit) });
  } catch (error) { return send(res, 500, false, error.message); }
};

export const createProduct = async (req, res) => {
  try {
    const validationError = validateProduct(req.body);
    if (validationError) return send(res, 400, false, validationError);
    const category = await Category.findById(req.body.category);
    if (!category) return send(res, 400, false, "Selected category does not exist");
    const sku = String(req.body.variants?.[0]?.sku || "").trim();
    if (sku && await Product.exists({ "variants.sku": sku })) return send(res, 409, false, "SKU already exists");
    const product = await Product.create({
      name: req.body.name.trim(), slug: await makeUniqueSlug(req.body.name),
      description: req.body.description.trim(), brand: req.body.brand.trim(), category: category._id,
      images: req.body.images.map((url) => url.trim()), price: Number(req.body.price),
      discountedPrice: req.body.discountedPrice === "" || req.body.discountedPrice == null ? undefined : Number(req.body.discountedPrice),
      stock: Number(req.body.stock), variants: req.body.variants || [], isActive: req.body.isActive !== false, seller: req.user.id,
      tags: Array.isArray(req.body.tags) ? req.body.tags : [],
    });
    await product.populate("category", "name");
    return send(res, 201, true, "Product created successfully", product);
  } catch (error) {
    if (error.code === 11000) return send(res, 409, false, "A product with this name already exists");
    return send(res, 500, false, error.message);
  }
};

export const updateProduct = async (req, res) => {
  try {
    const validationError = validateProduct(req.body);
    if (validationError) return send(res, 400, false, validationError);
    const product = await Product.findById(req.params.id);
    if (!product) return send(res, 404, false, "Product not found");
    const category = await Category.findById(req.body.category);
    if (!category) return send(res, 400, false, "Selected category does not exist");
    const sku = String(req.body.variants?.[0]?.sku || "").trim();
    if (sku && await Product.exists({ "variants.sku": sku, _id: { $ne: product._id } })) return send(res, 409, false, "SKU already exists");
    product.name = req.body.name.trim();
    product.slug = await makeUniqueSlug(req.body.name, product._id);
    product.description = req.body.description.trim();
    product.brand = req.body.brand.trim();
    product.category = category._id;
    product.images = req.body.images.map((url) => url.trim());
    product.price = Number(req.body.price);
    product.discountedPrice = req.body.discountedPrice === "" || req.body.discountedPrice == null ? undefined : Number(req.body.discountedPrice);
    product.stock = Number(req.body.stock);
    product.variants = req.body.variants || [];
    product.isActive = req.body.isActive !== false;
    product.tags = Array.isArray(req.body.tags) ? req.body.tags : [];
    await product.save();
    await product.populate("category", "name");
    return send(res, 200, true, "Product updated successfully", product);
  } catch (error) {
    if (error.code === 11000) return send(res, 409, false, "A product with this name already exists");
    return send(res, 500, false, error.message);
  }
};

export const deleteProduct = async (req, res) => {
  try {
    const product = await Product.findByIdAndDelete(req.params.id);
    if (!product) return send(res, 404, false, "Product not found");
    return send(res, 200, true, "Product deleted successfully");
  } catch (error) { return send(res, 500, false, error.message); }
};


export const updateProductStock = async (req, res) => {
  try {
    const stock = Number(req.body.stock);
    if (!Number.isInteger(stock) || stock < 0) return send(res, 400, false, "Stock must be a non-negative whole number");
    const product = await Product.findById(req.params.id);
    if (!product) return send(res, 404, false, "Product not found");
    product.stock = stock;
    await product.save();
    return send(res, 200, true, "Stock updated successfully", { _id: product._id, stock: product.stock });
  } catch (error) { return send(res, 500, false, error.message); }
};

export const getProductStats = async (req, res) => {
  try {
    const [totalProducts, activeProducts, inactiveProducts, lowStockProducts, outOfStockProducts] = await Promise.all([
      Product.countDocuments(), Product.countDocuments({ isActive: true }), Product.countDocuments({ isActive: false }),
      Product.countDocuments({ stock: { $gt: 0, $lte: 10 } }), Product.countDocuments({ stock: 0 }),
    ]);
    return res.json({ success: true, data: { totalProducts, activeProducts, inactiveProducts, lowStockProducts, outOfStockProducts } });
  } catch (error) { return send(res, 500, false, error.message); }
};
