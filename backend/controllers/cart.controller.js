import mongoose from "mongoose";
import Cart from "../models/cart.model.js";
import Product from "../models/product.model.js";
import { sendResponse } from "../controllers/auth.controller.js";

const findVariantById = (variants, variantId) => Array.isArray(variants)
  ? variants.find((variant) => String(variant?._id || "") === String(variantId || "")) || null
  : null;

export const getCart = async (req, res) => {
  try {
    const cart = await Cart.findOne({ userId: req.user.id, status: "active" })
      .populate({ path: "items.productId", select: "name price discountedPrice images brand stock variants isAvailable isActive category", populate: { path: "category", select: "name slug" } });
    if (!cart) return sendResponse(res, 200, true, "Cart is empty", { userId: req.user.id, items: [], totalAmount: 0 });
    const items = cart.items.map((item) => {
      const row = item.toObject();
      const product = row.productId;
      const selectedVariant = findVariantById(product?.variants, row.variant?.variantId);
      if (selectedVariant) {
        row.variant = { ...row.variant, groupKey: selectedVariant.groupKey, images: selectedVariant.images || [], label: selectedVariant.label, color: selectedVariant.color, colorCode: selectedVariant.colorCode, size: selectedVariant.size, material: selectedVariant.material, unit: selectedVariant.unit, value: selectedVariant.value, sku: selectedVariant.sku, price: selectedVariant.price ?? product.price, discountedPrice: selectedVariant.discountedPrice, stock: selectedVariant.stock };
      }
      return row;
    });
    const totalAmount = items.reduce((sum, item) => {
      const product = item.productId;
      if (!product) return sum;
      const variantPrice = Number(item.variant?.price);
      const basePriceApplies = item.variant?.price == null || variantPrice === Number(product.price);
      const regularPrice = Number.isFinite(variantPrice) && variantPrice > 0 ? variantPrice : Number(product.price);
      const variantDiscount = Number(item.variant?.discountedPrice);
      const discount = Number.isFinite(variantDiscount) && variantDiscount > 0 && variantDiscount < regularPrice
        ? variantDiscount
        : basePriceApplies && Number(product.discountedPrice) > 0 && Number(product.discountedPrice) < regularPrice ? Number(product.discountedPrice) : regularPrice;
      return sum + discount * item.quantity;
    }, 0);
    return sendResponse(res, 200, true, "Cart fetched successfully", { _id: cart._id, userId: cart.userId, items, totalAmount, status: cart.status });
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
    let selectedVariant = null;
    if (variant.variantId && product.variants?.length) selectedVariant = findVariantById(product.variants, variant.variantId);
    if (!selectedVariant && product.variants?.length) {
      const keys = ["size", "color", "material", "unit", "value", "label"].filter((key) => variant[key]);
      if (keys.length) selectedVariant = product.variants.find((option) => keys.every((key) => String(option[key] || "") === String(variant[key])));
      if (!selectedVariant && product.variants.length === 1) selectedVariant = product.variants[0];
      if (!selectedVariant) return sendResponse(res, 400, false, "Select an available product variant");
    }
    const selectedStock = selectedVariant ? Number(selectedVariant.stock || 0) : Number(product.stock || 0);
    const cartVariant = selectedVariant ? {
      variantId: selectedVariant._id,
      groupKey: selectedVariant.groupKey,
      images: selectedVariant.images || [],
      label: selectedVariant.label, color: selectedVariant.color, colorCode: selectedVariant.colorCode,
      size: selectedVariant.size, material: selectedVariant.material, unit: selectedVariant.unit, value: selectedVariant.value,
      sku: selectedVariant.sku, price: selectedVariant.price ?? product.price,
      discountedPrice: selectedVariant.discountedPrice, stock: selectedStock
    } : variant;
    if (selectedStock < 1) return sendResponse(res, 400, false, "Selected option is out of stock");
    let cart = await Cart.findOne({ userId: req.user.id, status: "active" });
    const sameProductItems = cart?.items.filter((item) => String(item.productId) === String(productId)) || [];
    const sameVariant = (item) => selectedVariant
      ? String(item.variant?.variantId || "") === String(selectedVariant._id)
      : !item.variant?.variantId && String(item.variant?.size || "") === String(cartVariant.size || "")
        && String(item.variant?.color || "") === String(cartVariant.color || "")
        && String(item.variant?.material || "") === String(cartVariant.material || "");
    const existing = sameProductItems.find(sameVariant);
    const requestedTotal = quantity + sameProductItems.filter(sameVariant).reduce((sum, item) => sum + (Number(item.quantity) || 0), 0);
    if (requestedTotal > selectedStock) return sendResponse(res, 400, false, `Only ${selectedStock} item(s) are available for this option`);
    if (!cart) cart = await Cart.create({ userId: req.user.id, items: [{ productId, quantity, variant: cartVariant }] });
    else {
      if (existing) { existing.quantity += quantity; if (Object.keys(cartVariant).length) existing.variant = cartVariant; }
      else cart.items.push({ productId, quantity, variant: cartVariant });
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
    const selectedVariant = item.variant?.variantId ? findVariantById(product.variants, item.variant.variantId) : null;
    if (item.variant?.variantId && !selectedVariant) return sendResponse(res, 409, false, "This product option is no longer available. Remove it and choose another option.");
    const availableStock = selectedVariant ? Number(selectedVariant.stock || 0) : Number(product.stock || 0);
    const otherQuantity = cart.items.filter((entry) => String(entry.productId) === String(item.productId) && String(entry._id) !== String(item._id) && String(entry.variant?.variantId || "") === String(item.variant?.variantId || "")).reduce((sum, entry) => sum + Number(entry.quantity || 0), 0);
    if (otherQuantity + quantity > availableStock) return sendResponse(res, 400, false, `Only ${Math.max(0, availableStock - otherQuantity)} item(s) are available for this option`);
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
