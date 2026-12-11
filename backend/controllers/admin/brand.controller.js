import Brand from "../../models/brand.model.js";
import Product from "../../models/product.model.js";
import { escapeRegex } from "../../utils/regex.js";

const send = (res, status, success, message, data = null) => res.status(status).json({ success, message, data });
const slugify = (value) => value.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export const getBrands = async (_req, res) => {
  try {
    const brands = await Brand.find({}).sort({ name: 1 });
    return res.json({ success: true, data: brands, count: brands.length });
  } catch (error) { return send(res, 500, false, error.message); }
};

export const createBrand = async (req, res) => {
  try {
    const name = String(req.body.name || "").trim();
    if (name.length < 2 || name.length > 60) return send(res, 400, false, "Brand name must be between 2 and 60 characters");
    if (req.body.logo && !/^https?:\/\//i.test(req.body.logo)) return send(res, 400, false, "Logo must be a valid HTTP(S) URL");
    const existing = await Brand.findOne({ name: { $regex: `^${escapeRegex(name)}$`, $options: "i" } });
    if (existing) return send(res, 409, false, "Brand already exists");
    const brand = await Brand.create({ name, slug: `${slugify(name)}-${Date.now().toString(36)}`, description: String(req.body.description || "").trim(), logo: String(req.body.logo || "").trim(), isActive: req.body.isActive !== false });
    return send(res, 201, true, "Brand created successfully", brand);
  } catch (error) { return send(res, error.code === 11000 ? 409 : 500, false, error.code === 11000 ? "Brand already exists" : error.message); }
};

export const updateBrand = async (req, res) => {
  try {
    const brand = await Brand.findById(req.params.id);
    if (!brand) return send(res, 404, false, "Brand not found");
    const name = String(req.body.name || "").trim();
    if (name.length < 2 || name.length > 60) return send(res, 400, false, "Brand name must be between 2 and 60 characters");
    if (req.body.logo && !/^https?:\/\//i.test(req.body.logo)) return send(res, 400, false, "Logo must be a valid HTTP(S) URL");
    const duplicate = await Brand.findOne({ name: { $regex: `^${escapeRegex(name)}$`, $options: "i" }, _id: { $ne: brand._id } });
    if (duplicate) return send(res, 409, false, "Brand already exists");
    brand.name = name; brand.slug = slugify(name); brand.description = String(req.body.description || "").trim();
    brand.logo = String(req.body.logo || "").trim(); brand.isActive = req.body.isActive !== false;
    await brand.save();
    return send(res, 200, true, "Brand updated successfully", brand);
  } catch (error) { return send(res, 500, false, error.message); }
};

export const deleteBrand = async (req, res) => {
  try {
    const brand = await Brand.findById(req.params.id);
    if (!brand) return send(res, 404, false, "Brand not found");
    const products = await Product.countDocuments({ brand: brand.name });
    if (products) return send(res, 409, false, "Cannot delete a brand that is assigned to products");
    await brand.deleteOne();
    return send(res, 200, true, "Brand deleted successfully");
  } catch (error) { return send(res, 500, false, error.message); }
};
