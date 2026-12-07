import mongoose from "mongoose";
import Wishlist from "../models/wishlist.model.js";
import Product from "../models/product.model.js";
import { sendResponse } from "../controllers/auth.controller.js";

export const getWishlist = async (req, res) => {
  try {
    const wishlist = await Wishlist.findOne({ userId: req.user.id })
      .populate("items.productId", "name price discountedPrice images brand stock isAvailable isActive variants");
    return sendResponse(res, 200, true, "Wishlist fetched successfully", wishlist || { userId: req.user.id, items: [] });
  } catch (error) { return sendResponse(res, 500, false, error.message); }
};

export const addToWishlist = async (req, res) => {
  try {
    const { productId } = req.body;
    if (!mongoose.isValidObjectId(productId)) return sendResponse(res, 400, false, "A valid product is required");
    const product = await Product.findOne({ _id: productId, isActive: true, isAvailable: true });
    if (!product) return sendResponse(res, 404, false, "Product not found or unavailable");

    let wishlist = await Wishlist.findOne({ userId: req.user.id });
    if (!wishlist) wishlist = await Wishlist.create({ userId: req.user.id, items: [{ productId }] });
    else {
      if (wishlist.items.some((item) => String(item.productId) === String(productId))) {
        return sendResponse(res, 409, false, "Product is already in your wishlist");
      }
      wishlist.items.push({ productId });
      await wishlist.save();
    }
    return sendResponse(res, 200, true, "Item added to wishlist successfully", wishlist);
  } catch (error) { return sendResponse(res, 500, false, error.message); }
};

export const removeFromWishlist = async (req, res) => {
  try {
    const { productId } = req.params;
    if (!mongoose.isValidObjectId(productId)) return sendResponse(res, 400, false, "Invalid product ID");
    const wishlist = await Wishlist.findOne({ userId: req.user.id });
    if (!wishlist) return sendResponse(res, 200, true, "Wishlist is already empty", { items: [] });
    wishlist.items = wishlist.items.filter((item) => String(item.productId) !== String(productId));
    await wishlist.save();
    return sendResponse(res, 200, true, "Item removed from wishlist", wishlist);
  } catch (error) { return sendResponse(res, 500, false, error.message); }
};

export const checkWishlist = async (req, res) => {
  try {
    const { productId } = req.params;
    if (!mongoose.isValidObjectId(productId)) return sendResponse(res, 400, false, "Invalid product ID");
    const wishlist = await Wishlist.findOne({ userId: req.user.id }).select("items.productId");
    const isInWishlist = Boolean(wishlist?.items.some((item) => String(item.productId) === String(productId)));
    return sendResponse(res, 200, true, "Wishlist check completed", { isInWishlist });
  } catch (error) { return sendResponse(res, 500, false, error.message); }
};
