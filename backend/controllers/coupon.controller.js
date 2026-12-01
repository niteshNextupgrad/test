import Coupon from "../models/coupon.model.js";
import { sendResponse } from "../controllers/auth.controller.js";

//Get all coupons (Admin) or active coupons
export const getCoupons = async (req, res) => {
  try {
    const query = req.user.role === "admin" ? {} : { isActive: true, expiresAt: { $gt: Date.now() } };

    const coupons = await Coupon.find(query).sort({ createdAt: -1 });
    return sendResponse(res, 200, true, "Coupons fetched successfully", coupons);
  } catch (error) {
    return sendResponse(res, 500, false, error.message);
  }
};

//Get single coupon
export const getCoupon = async (req, res) => {
  try {
    const coupon = await Coupon.findById(req.params.id);
    if (!coupon) {
      return sendResponse(res, 404, false, "Coupon not found");
    }

    if (req.user.role !== "admin") {
      return sendResponse(res, 403, false, "Admin access required");
    }

    return sendResponse(res, 200, true, "Coupon fetched successfully", coupon);
  } catch (error) {
    return sendResponse(res, 500, false, error.message);
  }
};

//Create coupon (Admin only)
export const createCoupon = async (req, res) => {
  try {
    const { code, name, discountType, discountValue, minOrderPrice, expiresAt, isActive } = req.body;

    const couponExists = await Coupon.findOne({ code });
    if (couponExists) {
      return sendResponse(res, 400, false, "Coupon code already exists");
    }

    const coupon = await Coupon.create({
      code,
      name,
      discountType,
      discountValue,
      minOrderPrice,
      expiresAt,
      isActive: isActive !== undefined ? isActive : true
    });

    return sendResponse(res, 201, true, "Coupon created successfully", coupon);
  } catch (error) {
    return sendResponse(res, 500, false, error.message);
  }
};

//Update coupon
export const updateCoupon = async (req, res) => {
  try {
    const coupon = await Coupon.findById(req.params.id);
    if (!coupon) {
      return sendResponse(res, 404, false, "Coupon not found");
    }

    const { code, name, discountType, discountValue, minOrderPrice, expiresAt, isActive } = req.body;
    coupon.code = code || coupon.code;
    coupon.name = name || coupon.name;
    coupon.discountType = discountType || coupon.discountType;
    coupon.discountValue = discountValue || coupon.discountValue;
    coupon.minOrderPrice = minOrderPrice || coupon.minOrderPrice;
    coupon.expiresAt = expiresAt || coupon.expiresAt;
    coupon.isActive = isActive !== undefined ? isActive : coupon.isActive;

    const updatedCoupon = await coupon.save();
    return sendResponse(res, 200, true, "Coupon updated successfully", updatedCoupon);
  } catch (error) {
    return sendResponse(res, 500, false, error.message);
  }
};

//Delete coupon
export const deleteCoupon = async (req, res) => {
  try {
    const coupon = await Coupon.findById(req.params.id);
    if (!coupon) {
      return sendResponse(res, 404, false, "Coupon not found");
    }

    await coupon.deleteOne();
    return sendResponse(res, 200, true, "Coupon deleted successfully");
  } catch (error) {
    return sendResponse(res, 500, false, error.message);
  }
};

//Validate coupon code
export const validateCoupon = async (req, res) => {
  try {
    const { code } = req.params;
    const { orderAmount } = req.query;

    const coupon = await Coupon.findOne({
      code: code.toLowerCase(),
      isActive: true,
      expiresAt: { $gt: Date.now() }
    });

    if (!coupon) {
      return sendResponse(res, 404, false, "Invalid or expired coupon code");
    }

    // Check minimum order price
    if (orderAmount && parseFloat(orderAmount) < coupon.minOrderPrice) {
      return sendResponse(res, 400, false, `Minimum order amount of ₹${coupon.minOrderPrice} required`);
    }

    // Calculate discount
    let discountAmount = 0;
    if (coupon.discountType === "percentage") {
      discountAmount = (parseFloat(orderAmount || 0) * coupon.discountValue) / 100;
    } else {
      discountAmount = coupon.discountValue;
    }

    return sendResponse(res, 200, true, "Coupon valid", {
      coupon,
      discountAmount
    });
  } catch (error) {
    return sendResponse(res, 500, false, error.message);
  }
};
