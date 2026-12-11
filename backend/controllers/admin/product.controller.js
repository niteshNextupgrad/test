import mongoose from "mongoose";
import Product from "../../models/product.model.js";
import Category from "../../models/category.model.js";
import Cart from "../../models/cart.model.js";
import Wishlist from "../../models/wishlist.model.js";
import { notifyPriceDropSubscribers } from "../product-engagement.controller.js";
import { recordInventoryMovement } from "../../services/inventory.service.js";
import { getEffectiveProductPrice } from "../../utils/product-pricing.js";
import { escapeRegex } from "../../utils/regex.js";

const slugify = (value) => value.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const send = (res, status, success, message, data = null) => res.status(status).json({ success, message, data });

const validateProduct = (body) => {
  const { name, description, brand, category, price, stock, images } = body;
  if (!name || String(name).trim().length < 2) return "Product name must contain at least 2 characters";
  if (!description || String(description).trim().length < 10) return "Description must contain at least 10 characters";
  if (!brand || !String(brand).trim()) return "Brand is required";
  if (!mongoose.isValidObjectId(category)) return "Select a valid category";
  if (!Number.isFinite(Number(price)) || Number(price) <= 0) return "Price must be greater than zero";
  if (!Number.isInteger(Number(stock)) || Number(stock) < 0) return "Stock must be a non-negative whole number";
  if (!Array.isArray(images) || images.length < 1 || images.length > 10 || images.some((url) => typeof url !== "string" || !/^https?:\/\//i.test(url.trim()))) return "Upload between 1 and 10 valid product images";
  if (body.discountedPrice !== undefined && body.discountedPrice !== "" && (!Number.isFinite(Number(body.discountedPrice)) || Number(body.discountedPrice) < 0 || Number(body.discountedPrice) >= Number(price))) return "Discounted price must be less than regular price";
  if (body.variants !== undefined && !Array.isArray(body.variants)) return "Variants must be an array";
  if (body.variantGroups !== undefined && !Array.isArray(body.variantGroups)) return "Variant groups must be an array";
  const variants = Array.isArray(body.variants) ? body.variants : [];
  const variantGroups = Array.isArray(body.variantGroups) ? body.variantGroups : [];
  if (variants.length > 500) return "A product cannot have more than 500 sellable combinations";
  if (variantGroups.length > 50) return "A product cannot have more than 50 option groups";
  const groupKeys = variantGroups.map((group) => String(group?.key || "").trim());
  const groupNames = variantGroups.map((group) => String(group?.value || "").trim().toLowerCase());
  if (groupKeys.some((key) => !key) || new Set(groupKeys).size !== groupKeys.length) return "Each variant group must have a unique key";
  if (new Set(groupNames).size !== groupNames.length) return "Each colour or option group must have a unique name";
  for (const group of variantGroups) {
    if (!String(group?.value || "").trim()) return "Every variant group needs a name or value";
    if (!Array.isArray(group.images) || group.images.length < 1 || group.images.length > 10 || group.images.some((url) => typeof url !== "string" || !/^https?:\/\//i.test(url.trim()))) return "Upload between 1 and 10 valid images for every colour group";
  }
  const skus = variants.map((v) => String(v?.sku || "").trim().toLowerCase()).filter(Boolean);
  if (new Set(skus).size !== skus.length) return "Each variant must have a unique SKU";
  const combinations = variants.map((variant) => {
    const dimensions = [variant?.groupKey, variant?.color, variant?.size, variant?.material, variant?.unit, variant?.value]
      .map((part) => String(part || "").trim().toLowerCase());
    if (dimensions.some(Boolean)) return dimensions.join("|");
    return `label:${String(variant?.label || variant?.sku || "").trim().toLowerCase()}`;
  }).filter((key) => !key.endsWith(":"));
  if (new Set(combinations).size !== combinations.length) return "Duplicate option combinations are not allowed";
  const validGroupKeys = new Set(groupKeys);
  for (const variant of variants) {
    if (variant.groupKey && !validGroupKeys.has(String(variant.groupKey))) return "A variant refers to an unknown option group";
    if (variant.price !== undefined && variant.price !== "" && (!Number.isFinite(Number(variant.price)) || Number(variant.price) <= 0)) return "Variant price must be greater than zero";
    if (variant.discountedPrice !== undefined && variant.discountedPrice !== "" && (!Number.isFinite(Number(variant.discountedPrice)) || Number(variant.discountedPrice) < 0 || Number(variant.discountedPrice) >= Number(variant.price || price))) return "Variant discounted price must be lower than its price";
    if (variant.stock !== undefined && (!Number.isInteger(Number(variant.stock)) || Number(variant.stock) < 0)) return "Variant stock must be a non-negative whole number";
    if (variant.sku && String(variant.sku).trim().length > 50) return "SKU must be 50 characters or less";
    if (variant.images && (!Array.isArray(variant.images) || variant.images.length > 10 || variant.images.some((url) => typeof url !== "string" || !/^https?:\/\//i.test(url.trim())))) return "Variant images must contain up to 10 valid HTTP(S) URLs";
  }
  for (const key of groupKeys) if (!variants.some((variant) => String(variant?.groupKey || "") === key)) return "Every option group must contain at least one sellable combination";
  if (body.attributes !== undefined && (typeof body.attributes !== "object" || body.attributes === null || Array.isArray(body.attributes))) return "Product attributes must be an object";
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
    if (String(search).trim()) filter.$or = [
      { name: { $regex: escapeRegex(search), $options: "i" } },
      { brand: { $regex: escapeRegex(search), $options: "i" } },
      { slug: { $regex: escapeRegex(search), $options: "i" } },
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
    const skus = (req.body.variants || []).map((variant) => String(variant.sku || "").trim()).filter(Boolean);
    if (skus.length && await Product.exists({ "variants.sku": { $in: skus } })) return send(res, 409, false, "One or more variant SKUs already exist");
    const variantGroups = (req.body.variantGroups || []).map((group) => ({
      key: String(group.key).trim(), name: String(group.name || "Color").trim(), value: String(group.value).trim(),
      colorCode: String(group.colorCode || "").trim(), images: Array.isArray(group.images) ? group.images.map((url) => String(url).trim()) : [],
    }));
    const groupMap = new Map(variantGroups.map((group) => [group.key, group]));
    const variants = (req.body.variants || []).map((variant) => ({
      ...variant,
      groupKey: String(variant.groupKey || "").trim(),
      color: variant.groupKey && groupMap.has(String(variant.groupKey)) ? groupMap.get(String(variant.groupKey)).value : String(variant.color || "").trim(),
      colorCode: variant.groupKey && groupMap.has(String(variant.groupKey)) ? groupMap.get(String(variant.groupKey)).colorCode : String(variant.colorCode || "").trim(),
      sku: String(variant.sku || "").trim(),
      price: variant.price === "" || variant.price == null ? Number(req.body.price) : Number(variant.price),
      discountedPrice: variant.discountedPrice === "" || variant.discountedPrice == null ? undefined : Number(variant.discountedPrice),
      stock: Number(variant.stock || 0),
      images: variant.groupKey && groupMap.has(String(variant.groupKey)) ? groupMap.get(String(variant.groupKey)).images : (Array.isArray(variant.images) ? variant.images.map((url) => String(url).trim()) : []),
    }));
    const product = await Product.create({
      name: req.body.name.trim(), slug: await makeUniqueSlug(req.body.name),
      description: req.body.description.trim(), brand: req.body.brand.trim(), category: category._id,
      images: req.body.images.map((url) => url.trim()), price: Number(req.body.price),
      discountedPrice: req.body.discountedPrice === "" || req.body.discountedPrice == null ? undefined : Number(req.body.discountedPrice),
      stock: variants.length ? variants.reduce((sum, variant) => sum + Number(variant.stock || 0), 0) : Number(req.body.stock), variants, variantGroups, attributes: req.body.attributes || {},
      specifications: Array.isArray(req.body.specifications) ? req.body.specifications : [],
      isActive: req.body.isActive !== false, isAvailable: req.body.isAvailable !== false, seller: req.user.id,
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
    const skus = (req.body.variants || []).map((variant) => String(variant.sku || "").trim()).filter(Boolean);
    if (skus.length && await Product.exists({ "variants.sku": { $in: skus }, _id: { $ne: product._id } })) return send(res, 409, false, "One or more variant SKUs already exist");
    const oldEffectivePrice = getEffectiveProductPrice(product);
    const previousStockTotal = Number(product.stock || 0);
    product.name = req.body.name.trim();
    product.slug = await makeUniqueSlug(req.body.name, product._id);
    product.description = req.body.description.trim();
    product.brand = req.body.brand.trim();
    product.category = category._id;
    product.images = req.body.images.map((url) => url.trim());
    product.price = Number(req.body.price);
    product.discountedPrice = req.body.discountedPrice === "" || req.body.discountedPrice == null ? undefined : Number(req.body.discountedPrice);
    product.variantGroups = (req.body.variantGroups || []).map((group) => ({
      key: String(group.key).trim(), name: String(group.name || "Color").trim(), value: String(group.value).trim(),
      colorCode: String(group.colorCode || "").trim(), images: Array.isArray(group.images) ? group.images.map((url) => String(url).trim()) : [],
    }));
    const groupMap = new Map(product.variantGroups.map((group) => [group.key, group]));
    product.variants = (req.body.variants || []).map((variant) => ({
      ...variant,
      groupKey: String(variant.groupKey || "").trim(),
      color: variant.groupKey && groupMap.has(String(variant.groupKey)) ? groupMap.get(String(variant.groupKey)).value : String(variant.color || "").trim(),
      colorCode: variant.groupKey && groupMap.has(String(variant.groupKey)) ? groupMap.get(String(variant.groupKey)).colorCode : String(variant.colorCode || "").trim(),
      sku: String(variant.sku || "").trim(),
      price: variant.price === "" || variant.price == null ? Number(req.body.price) : Number(variant.price),
      discountedPrice: variant.discountedPrice === "" || variant.discountedPrice == null ? undefined : Number(variant.discountedPrice),
      stock: Number(variant.stock || 0),
      images: variant.groupKey && groupMap.has(String(variant.groupKey)) ? groupMap.get(String(variant.groupKey)).images : (Array.isArray(variant.images) ? variant.images.map((url) => String(url).trim()) : []),
    }));
    product.stock = product.variants.length ? product.variants.reduce((sum, variant) => sum + Number(variant.stock || 0), 0) : Number(req.body.stock);
    product.attributes = req.body.attributes || {};
    product.specifications = Array.isArray(req.body.specifications) ? req.body.specifications : [];
    product.isAvailable = req.body.isAvailable !== false;
    product.isActive = req.body.isActive !== false;
    product.tags = Array.isArray(req.body.tags) ? req.body.tags : [];
    await product.save();
    if (Number(product.stock || 0) !== previousStockTotal) {
      await recordInventoryMovement({ productId: product._id, movementType: "ADJUSTMENT", quantityDelta: Number(product.stock || 0) - previousStockTotal, previousStock: previousStockTotal, newStock: Number(product.stock || 0), note: "Stock changed while editing product or variants", actor: req.user.id });
    }
    const newEffectivePrice = getEffectiveProductPrice(product);
    if (newEffectivePrice < oldEffectivePrice) {
      await notifyPriceDropSubscribers(product, oldEffectivePrice, newEffectivePrice).catch((error) => console.error("Price alert notification failed:", error.message));
    }
    await product.populate("category", "name");
    return send(res, 200, true, "Product updated successfully", product);
  } catch (error) {
    if (error.code === 11000) return send(res, 409, false, "A product with this name already exists");
    return send(res, 500, false, error.message);
  }
};

export const deleteProduct = async (req, res) => {
  try {
    // Archive instead of hard-deleting: historical orders, reviews and support records
    // keep their product snapshot and remain auditable.
    const product = await Product.findById(req.params.id);
    if (!product) return send(res, 404, false, "Product not found");
    product.isActive = false;
    product.isAvailable = false;
    await product.save();
    await Promise.all([
      Cart.updateMany({ status: "active", "items.productId": product._id }, { $pull: { items: { productId: product._id } } }),
      Wishlist.updateMany({ "items.productId": product._id }, { $pull: { items: { productId: product._id } } }),
    ]);
    return send(res, 200, true, "Product archived and removed from active carts and wishlists", { _id: product._id, isActive: false, isAvailable: false });
  } catch (error) { return send(res, 500, false, error.message); }
};


export const updateProductStock = async (req, res) => {
  try {
    const stock = Number(req.body.stock);
    if (!Number.isInteger(stock) || stock < 0) return send(res, 400, false, "Stock must be a non-negative whole number");
    const product = await Product.findById(req.params.id);
    if (!product) return send(res, 404, false, "Product not found");
    if (product.variants?.length) return send(res, 400, false, "This product has option-level stock. Update quantities for each variant in Product Management.");
    const previousStock = Number(product.stock || 0);
    product.stock = stock;
    await product.save();
    await recordInventoryMovement({ productId: product._id, movementType: "ADJUSTMENT", quantityDelta: stock - previousStock, previousStock, newStock: stock, note: "Manual stock adjustment", actor: req.user.id });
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


const csvCell = (value) => `"${String(value ?? '').replace(/"/g, '""')}"`;
export const exportProductsCsv = async (_req, res) => {
  try {
    const products = await Product.find().populate('category', 'name').sort({ createdAt: -1 }).lean();
    const headers = ['name','description','brand','categoryId','categoryName','price','discountedPrice','stock','imageUrls','isActive','slug'];
    const rows = products.map(p => [p.name,p.description,p.brand,p.category?._id,p.category?.name,p.price,p.discountedPrice,p.stock,(p.images||[]).join('|'),p.isActive,p.slug]);
    const csv = [headers, ...rows].map(row => row.map(csvCell).join(',')).join('\r\n');
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="mystore-products.csv"');
    return res.status(200).send(`\uFEFF${csv}`);
  } catch (error) { return send(res, 500, false, error.message); }
};


export const importProductsCsv = async (req, res) => {
  try {
    const raw = String(req.body?.csv || "");

    if (!raw.trim() || raw.length > 5_000_000) {
      return send(res, 400, false, "Upload a CSV file smaller than 5 MB");
    }

    const parseLine = (line) => {
      const out = [];
      let value = "";
      let quoted = false;

      for (let i = 0; i < line.length; i++) {
        const ch = line[i];

        if (ch === '"' && line[i + 1] === '"' && quoted) {
          value += '"';
          i++;
        } else if (ch === '"') {
          quoted = !quoted;
        } else if (ch === "," && !quoted) {
          out.push(value);
          value = "";
        } else {
          value += ch;
        }
      }

      out.push(value);
      return out;
    };

    const lines = raw
      .replace(/^\uFEFF/, "")
      .split(/\r?\n/)
      .filter(line => line.trim());

    if (lines.length < 2) {
      return send(res, 400, false, "CSV must include a header and at least one product row");
    }

    const headers = parseLine(lines.shift()).map(h => h.trim());

    const required = [
      "name",
      "description",
      "brand",
      "categoryId",
      "price",
      "stock",
      "imageUrls"
    ];

    const missing = required.filter(key => !headers.includes(key));

    if (missing.length) {
      return send(res, 400, false, `Missing CSV columns: ${missing.join(", ")}`);
    }

    const created = [];
    const skipped = [];
    const errors = [];

    // Normalize text for duplicate comparison
    const normalize = value =>
      String(value || "").trim().replace(/\s+/g, " ").toLowerCase();

    // Also track products imported earlier in this same CSV
    const importedKeys = new Set();

    for (let index = 0; index < lines.length; index++) {
      try {
        const values = parseLine(lines[index]);

        const row = Object.fromEntries(
          headers.map((h, i) => [h, values[i] ?? ""])
        );

        const categoryId = String(row.categoryId).trim();
        const category = await Category.findById(categoryId);

        if (!category) {
          throw new Error("Category ID was not found");
        }

        const body = {
          name: String(row.name).trim(),
          description: String(row.description).trim(),
          brand: String(row.brand).trim(),
          category: categoryId,
          price: Number(row.price),
          discountedPrice: row.discountedPrice
            ? Number(row.discountedPrice)
            : undefined,
          stock: Number(row.stock),
          images: String(row.imageUrls)
            .split("|")
            .map(x => x.trim())
            .filter(Boolean),
          variants: [],
          variantGroups: []
        };

        const validation = validateProduct(body);

        if (validation) {
          throw new Error(validation);
        }

        const duplicateKey = [
          normalize(body.name),
          normalize(body.brand),
          String(category._id)
        ].join("|");

        // Skip duplicate rows in the same CSV
        if (importedKeys.has(duplicateKey)) {
          skipped.push({
            row: index + 2,
            name: body.name,
            reason: "Duplicate row in this CSV"
          });

          continue;
        }

        // Check existing products belonging to this seller
        const existingProduct = await Product.findOne({
          seller: req.user.id,
          category: category._id,
          name: {
            $regex: `^${body.name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`,
            $options: "i"
          },
          brand: {
            $regex: `^${body.brand.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`,
            $options: "i"
          }
        }).select("_id");

        if (existingProduct) {
          skipped.push({
            row: index + 2,
            name: body.name,
            reason: "Product already exists for this seller"
          });

          continue;
        }

        const base = slugify(body.name);
        let slug = base;
        let suffix = 1;

        while (await Product.exists({ slug })) {
          slug = `${base}-${suffix++}`;
        }

        const product = await Product.create({
          ...body,
          slug,
          category: category._id,
          seller: req.user.id,
          isActive: row.isActive?.toLowerCase() !== "false",
          isAvailable: true
        });

        importedKeys.add(duplicateKey);

        created.push({
          row: index + 2,
          id: product._id,
          name: product.name
        });

      } catch (error) {
        errors.push({
          row: index + 2,
          message: error.message
        });
      }
    }

    return res.status(errors.length ? 207 : 201).json({
      success: true,
      message: `Imported ${created.length}, skipped ${skipped.length} duplicates, ${errors.length} errors.`,
      data: {
        created,
        skipped,
        errors
      }
    });

  } catch (error) {
    return send(res, 500, false, error.message);
  }
};

