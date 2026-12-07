import mongoose from "mongoose";
import Cart from "../models/cart.model.js";
import Product from "../models/product.model.js";
import { sendResponse } from "../controllers/auth.controller.js";

export const getCart = async (req, res) => {
  try {
    const cart = await Cart.findOne({ userId: req.user.id, status: "active" })
      .populate({ path: "items.productId", select: "name price discountedPrice images brand stock isAvailable isActive category", populate: { path: "category", select: "name slug" } });
    if (!cart) return sendResponse(res, 200, true, "Cart is empty", { userId: req.user.id, items: [], totalAmount: 0 });
    const totalAmount = cart.items.reduce((sum, item) => {
      const product = item.productId;
      if (!product) return sum;
      const unitPrice = product.discountedPrice != null && product.discountedPrice < product.price ? product.discountedPrice : product.price;
      return sum + unitPrice * item.quantity;
    }, 0);
    return sendResponse(res, 200, true, "Cart fetched successfully", { _id: cart._id, userId: cart.userId, items: cart.items, totalAmount, status: cart.status });
  } catch (error) { return sendResponse(res, 500, false, error.message); }
};

export const addToCart = async (req, res) => {
  try {
    const { productId } = req.body;
    const variant = req.body.variant || {};
    const quantity = Number(req.body.quantity ?? 1);
    if (!mongoose.isValidObjectId(productId)) return sendResponse(res, 400, false, "A valid product is required");
    if (!Number.isInteger(quantity) || quantity < 1) return sendResponse(res, 400, false, "Quantity must be a positive whole number");
    const product = await Product.findOne({ _id: productId, isActive: true, isAvailable: true });
    if (!product) return sendResponse(res, 404, false, "Product not found or unavailable");
    const requestedVariantKeys = ["size", "color", "material"].filter((key) => variant[key]);
    if (requestedVariantKeys.length && (!product.variants?.length || !product.variants.some((option) => requestedVariantKeys.every((key) => String(option[key] || "") === String(variant[key]))))) {
      return sendResponse(res, 400, false, "Selected product variant is not available");
    }
    let cart = await Cart.findOne({ userId: req.user.id, status: "active" });
    const sameProductItems = cart?.items.filter((item) => String(item.productId) === String(productId)) || [];
    const sameVariant = (item) => String(item.variant?.size || "") === String(variant.size || "")
      && String(item.variant?.color || "") === String(variant.color || "")
      && String(item.variant?.material || "") === String(variant.material || "");
    const existing = sameProductItems.find(sameVariant);
    const requestedTotal = quantity + sameProductItems.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0);
    if (requestedTotal > product.stock) return sendResponse(res, 400, false, `Only ${product.stock} item(s) are available`);
    if (!cart) cart = await Cart.create({ userId: req.user.id, items: [{ productId, quantity, variant }] });
    else {
      if (existing) { existing.quantity += quantity; if (Object.keys(variant).length) existing.variant = variant; }
      else cart.items.push({ productId, quantity, variant });
      await cart.save();
    }
    return sendResponse(res, 200, true, "Item added to cart successfully", cart);
  } catch (error) { return sendResponse(res, 500, false, error.message); }
};

export const updateCartItem = async (req, res) => {
  try {
    const { productId: itemOrProductId } = req.params;
    const quantity = Number(req.body.quantity);
    if (!mongoose.isValidObjectId(itemOrProductId)) return sendResponse(res, 400, false, "Invalid cart item ID");
    if (!Number.isInteger(quantity) || quantity < 1) return sendResponse(res, 400, false, "Quantity must be a positive whole number");
    const cart = await Cart.findOne({ userId: req.user.id, status: "active" });
    if (!cart) return sendResponse(res, 404, false, "Cart not found");
    const item = cart.items.find((entry) => String(entry._id) === String(itemOrProductId))
      || cart.items.find((entry) => String(entry.productId) === String(itemOrProductId));
    if (!item) return sendResponse(res, 404, false, "Item not in cart");
    const product = await Product.findOne({ _id: item.productId, isActive: true, isAvailable: true });
    if (!product) return sendResponse(res, 404, false, "Product not found or unavailable");
    const otherQuantity = cart.items.filter((entry) => String(entry.productId) === String(item.productId) && String(entry._id) !== String(item._id)).reduce((sum, entry) => sum + Number(entry.quantity || 0), 0);
    if (otherQuantity + quantity > product.stock) return sendResponse(res, 400, false, `Only ${Math.max(0, product.stock - otherQuantity)} item(s) are available for this product`);
    item.quantity = quantity;
    await cart.save();
    return sendResponse(res, 200, true, "Cart item updated successfully", cart);
  } catch (error) { return sendResponse(res, 500, false, error.message); }
};

export const removeFromCart = async (req, res) => {
  try {
    const { productId } = req.params;
    const cart = await Cart.findOne({ userId: req.user.id, status: "active" });
    if (!cart) return sendResponse(res, 404, false, "Cart not found");
    const hasItemId = cart.items.some((item) => String(item._id) === String(productId));
    cart.items = cart.items.filter((item) => hasItemId ? String(item._id) !== String(productId) : String(item.productId) !== String(productId));
    await cart.save();
    return sendResponse(res, 200, true, "Item removed from cart successfully", cart);
  } catch (error) { return sendResponse(res, 500, false, error.message); }
};

export const clearCart = async (req, res) => {
  try {
    await Cart.findOneAndUpdate({ userId: req.user.id, status: "active" }, { items: [] });
    return sendResponse(res, 200, true, "Cart cleared successfully");
  } catch (error) { return sendResponse(res, 500, false, error.message); }
};
