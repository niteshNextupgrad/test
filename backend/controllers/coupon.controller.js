import Coupon from "../models/coupon.model.js";
import { sendResponse } from "./auth.controller.js";

const ADMIN_ROLES = ["admin", "superadmin", "product_manager", "order_manager", "support_staff", "marketing_manager"];
const validateCoupon = (body) => {
  const code = String(body.code || "").trim();
  const name = String(body.name || "").trim();
  const type = body.discountType;
  const value = Number(body.discountValue);
  const minOrder = Number(body.minOrderPrice ?? 0);
  const start = new Date(body.startsAt);
  const end = new Date(body.expiresAt);
  if (!/^[A-Z0-9_-]{3,30}$/i.test(code)) return "Coupon code must be 3–30 letters, numbers, hyphens or underscores";
  if (name.length < 2 || name.length > 100) return "Coupon name must be between 2 and 100 characters";
  if (!["percentage", "fixed"].includes(type)) return "Select a valid discount type";
  if (!Number.isFinite(value) || value <= 0 || (type === "percentage" && value > 100)) return "Enter a valid discount value";
  if (!Number.isFinite(minOrder) || minOrder < 0) return "Minimum order amount cannot be negative";
  if (body.usageLimit !== undefined && (!Number.isInteger(Number(body.usageLimit)) || Number(body.usageLimit) < 0)) return "Usage limit must be zero or a positive whole number";
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end < start) return "Expiry date must be on or after the start date";
  return null;
};

export const getCoupons = async (req, res) => {
  try {
    const query = ADMIN_ROLES.includes(req.user.role) ? {} : { isActive: true, startsAt: { $lte: new Date() }, expiresAt: { $gte: new Date() } };
    const coupons = await Coupon.find(query).sort({ createdAt: -1 });
    return sendResponse(res, 200, true, "Coupons fetched successfully", coupons);
  } catch (error) { return sendResponse(res, 500, false, error.message); }
};

export const getCoupon = async (req, res) => {
  try {
    const coupon = await Coupon.findById(req.params.id);
    if (!coupon) return sendResponse(res, 404, false, "Coupon not found");
    return sendResponse(res, 200, true, "Coupon fetched successfully", coupon);
  } catch (error) { return sendResponse(res, 400, false, "Invalid coupon ID"); }
};

export const createCoupon = async (req, res) => {
  try {
    const error = validateCoupon(req.body);
    if (error) return sendResponse(res, 400, false, error);
    const code = String(req.body.code).trim().toLowerCase();
    if (await Coupon.exists({ code })) return sendResponse(res, 409, false, "Coupon code already exists");
    const coupon = await Coupon.create({ code, name: String(req.body.name).trim(), description: String(req.body.description || "").trim(), discountType: req.body.discountType, discountValue: Number(req.body.discountValue), minOrderPrice: Number(req.body.minOrderPrice || 0), usageLimit: Number(req.body.usageLimit || 0), startsAt: req.body.startsAt, expiresAt: req.body.expiresAt, isActive: req.body.isActive !== false });
    return sendResponse(res, 201, true, "Coupon created successfully", coupon);
  } catch (error) { return sendResponse(res, error.code === 11000 ? 409 : 400, false, error.code === 11000 ? "Coupon code already exists" : error.message); }
};

export const updateCoupon = async (req, res) => {
  try {
    const coupon = await Coupon.findById(req.params.id);
    if (!coupon) return sendResponse(res, 404, false, "Coupon not found");
    const merged = { ...coupon.toObject(), ...req.body };
    const error = validateCoupon(merged);
    if (error) return sendResponse(res, 400, false, error);
    if (req.body.code) {
      const code = String(req.body.code).trim().toLowerCase();
      if (await Coupon.exists({ code, _id: { $ne: coupon._id } })) return sendResponse(res, 409, false, "Coupon code already exists");
      coupon.code = code;
    }
    for (const key of ["name", "description", "discountType", "discountValue", "minOrderPrice", "usageLimit", "startsAt", "expiresAt", "isActive"]) {
      if (req.body[key] !== undefined) coupon[key] = req.body[key];
    }
    await coupon.save();
    return sendResponse(res, 200, true, "Coupon updated successfully", coupon);
  } catch (error) { return sendResponse(res, 400, false, error.message); }
};

export const deleteCoupon = async (req, res) => {
  try {
    const coupon = await Coupon.findByIdAndDelete(req.params.id);
    if (!coupon) return sendResponse(res, 404, false, "Coupon not found");
    return sendResponse(res, 200, true, "Coupon deleted successfully");
  } catch (error) { return sendResponse(res, 500, false, error.message); }
};

export const validateCouponCode = async (req, res) => {
  try {
    const orderAmount = Number(req.query.orderAmount || 0);
    const coupon = await Coupon.findOne({ code: String(req.params.code).toLowerCase(), isActive: true, startsAt: { $lte: new Date() }, expiresAt: { $gte: new Date() } });
    if (!coupon) return sendResponse(res, 404, false, "Invalid or expired coupon code");
    if (coupon.usageLimit > 0 && coupon.usedBy.length >= coupon.usageLimit) return sendResponse(res, 400, false, "Coupon usage limit has been reached");
    if (coupon.usedBy.some((id) => String(id) === req.user.id)) return sendResponse(res, 400, false, "You have already used this coupon");
    if (orderAmount < coupon.minOrderPrice) return sendResponse(res, 400, false, `Minimum order amount of ₹${coupon.minOrderPrice} required`);
    const discountAmount = coupon.discountType === "percentage" ? (orderAmount * coupon.discountValue) / 100 : coupon.discountValue;
    return sendResponse(res, 200, true, "Coupon valid", { coupon: { code: coupon.code, name: coupon.name, discountType: coupon.discountType, discountValue: coupon.discountValue, minOrderPrice: coupon.minOrderPrice }, discountAmount: Math.min(discountAmount, orderAmount) });
  } catch (error) { return sendResponse(res, 500, false, error.message); }
};
