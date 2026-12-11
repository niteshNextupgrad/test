import mongoose from "mongoose";
import Razorpay from "razorpay";
import Order from "../models/order.model.js";
import Cart from "../models/cart.model.js";
import Product from "../models/product.model.js";
import Coupon from "../models/coupon.model.js";
import Payment from "../models/payment.model.js";
import StoreSetting from "../models/store-setting.model.js";
import Campaign from "../models/campaign.model.js";
import { recordCampaignConversion, reverseCampaignConversion } from "../services/campaign-tracking.service.js";
import { notifyOrderStatus } from "../services/notification.service.js";
import { recordInventoryMovement } from "../services/inventory.service.js";
import { sendResponse } from "./auth.controller.js";

const ADMIN_ROLES = ["admin", "superadmin", "product_manager", "order_manager", "support_staff", "marketing_manager"];
const ORDER_STATUSES = ["PENDING", "CONFIRMED", "PROCESSING", "PACKED", "SHIPPED", "OUT_FOR_DELIVERY", "DELIVERED", "CANCELLED"];
const STATUS_DATE_FIELDS = { CONFIRMED: "confirmedAt", PROCESSING: "processingAt", PACKED: "packedAt", SHIPPED: "shippedAt", OUT_FOR_DELIVERY: "outForDeliveryAt", DELIVERED: "deliveredAt" };
const statusRank = (status) => ORDER_STATUSES.indexOf(status);
const FREE_SHIPPING_AT = 500;
const SHIPPING_FEE = 99;

const restoreStock = async (orderItems) => {
  await Promise.all(orderItems.map((item) => {
    const inc = { stock: Number(item.quantity || 0) };
    if (item.variant?.variantId) inc["variants.$[variant].stock"] = Number(item.quantity || 0);
    return Product.findOneAndUpdate(
      { _id: item.productId, ...(item.variant?.variantId ? { "variants._id": item.variant.variantId } : {}) },
      { $inc: inc },
      { new: true, ...(item.variant?.variantId ? { arrayFilters: [{ "variant._id": item.variant.variantId }] } : {}) }
    ).then(async (updated) => {
      if (updated) await recordInventoryMovement({ productId: item.productId, variantId: item.variant?.variantId || null, sku: item.variant?.sku || '', movementType: 'ORDER_RELEASED', quantityDelta: Number(item.quantity || 0), previousStock: Number(updated.stock || 0) - Number(item.quantity || 0), newStock: Number(updated.stock || 0), note: 'Reserved stock released after order cancellation', reference: 'order-cancellation' });
      return updated;
    });
  }));
};

const cancelOrderRecord = async (order) => {
  if (order.orderStatus === "CANCELLED") return { error: "Order is already cancelled" };
  if (["SHIPPED", "OUT_FOR_DELIVERY", "DELIVERED"].includes(order.orderStatus)) return { error: "A shipped or out-for-delivery order cannot be cancelled" };
  if (order.isPaid) return { error: "This order is already paid. Process a verified refund before cancelling it." };
  order.orderStatus = "CANCELLED";
  order.isCancelled = true;
  order.cancelledAt = new Date();
  order.statusTimeline.push({ status: "CANCELLED", note: "Order cancelled", changedAt: order.cancelledAt });
  await order.save();
  if (order.campaignConversionTracked) {
    try { await reverseCampaignConversion(order); }
    catch (metricError) { console.error("Campaign cancellation metric reversal failed:", metricError.message); }
  }
  await restoreStock(order.orderItems);
  // A failed/abandoned checkout returns its reserved items to the customer's active cart.
  if (order.cartId) {
    const checkedOutCart = await Cart.findById(order.cartId);
    if (checkedOutCart && checkedOutCart.status === "checkedout") {
      const activeCart = await Cart.findOne({ userId: order.user, status: "active" });
      if (activeCart && String(activeCart._id) !== String(checkedOutCart._id)) {
        for (const oldItem of checkedOutCart.items) {
          const same = activeCart.items.find((item) => String(item.productId) === String(oldItem.productId)
            && String(item.variant?.size || "") === String(oldItem.variant?.size || "")
            && String(item.variant?.color || "") === String(oldItem.variant?.color || "")
            && String(item.variant?.material || "") === String(oldItem.variant?.material || ""));
          if (same) same.quantity += oldItem.quantity;
          else activeCart.items.push({ productId: oldItem.productId, quantity: oldItem.quantity, variant: oldItem.variant || {} });
        }
        await activeCart.save();
        await checkedOutCart.deleteOne();
      } else {
        checkedOutCart.status = "active";
        await checkedOutCart.save();
      }
    }
  }
  if (order.couponCode) await Coupon.updateOne({ code: order.couponCode }, { $pull: { usedBy: order.user } });
  await Payment.updateMany({ orderId: order._id, status: "PENDING" }, { $set: { status: "FAILED" } });
  return { order };
};

const findVariantById = (variants, variantId) => Array.isArray(variants)
  ? variants.find((variant) => String(variant?._id || "") === String(variantId || "")) || null
  : null;

export const getOrders = async (req, res) => {
  try {
    const query = ADMIN_ROLES.includes(req.user.role) ? {} : { user: req.user.id };
    const orders = await Order.find(query).populate("user", "name email").sort({ createdAt: -1 });
    return sendResponse(res, 200, true, "Orders fetched successfully", orders);
  } catch (error) { return sendResponse(res, 500, false, error.message); }
};

export const getOrder = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id).populate("user", "name email");
    if (!order) return sendResponse(res, 404, false, "Order not found");
    const ownerId = order.user?._id?.toString() || order.user?.toString();
    if (ownerId !== req.user.id && !ADMIN_ROLES.includes(req.user.role)) return sendResponse(res, 403, false, "Not authorized to view this order");
    return sendResponse(res, 200, true, "Order fetched successfully", order);
  } catch (error) { return sendResponse(res, 400, false, "Invalid order ID"); }
};

export const createOrder = async (req, res) => {
  const stockUpdates = [];
  let createdOrder = null;
  let couponUsed = false;
  let usedCouponCode = "";
  try {
    const { shippingAddress, paymentMethod, couponCode = "", campaignId = null } = req.body;
    if (!["COD", "ONLINE"].includes(paymentMethod)) return sendResponse(res, 400, false, "Select a valid payment method");
    const requiredAddressFields = ["firstName", "lastName", "address", "city", "state", "postalCode", "country", "phone"];
    if (!shippingAddress || requiredAddressFields.some((key) => !String(shippingAddress[key] || "").trim())) {
      return sendResponse(res, 400, false, "Complete all required shipping address fields");
    }

    const cart = await Cart.findOne({ userId: req.user.id, status: "active" }).populate("items.productId");
    if (!cart || !cart.items.length) return sendResponse(res, 400, false, "Cart is empty");

    let itemsPrice = 0;
    const orderItems = [];
    for (const cartItem of cart.items) {
      const product = cartItem.productId;
      const quantity = Number(cartItem.quantity);
      if (!product || !product.isActive || !product.isAvailable) throw new Error("One of the products in your cart is unavailable");
      if (!Number.isInteger(quantity) || quantity < 1) throw new Error(`Invalid quantity for ${product.name}`);
      const variant = cartItem.variant || {};
      let selectedVariant = variant.variantId ? findVariantById(product.variants, variant.variantId) : null;
      if (!selectedVariant && product.variants?.length) {
        const keys = ["size", "color", "material", "unit", "value", "label"].filter((key) => variant[key]);
        if (keys.length) selectedVariant = product.variants.find((option) => keys.every((key) => String(option[key] || "") === String(variant[key])));
        if (!selectedVariant && product.variants.length === 1) selectedVariant = product.variants[0];
        // Legacy carts created before variants were introduced may have no option snapshot.
        // Keep those cart lines purchasable at the product-level price/stock; new add-to-cart
        // requests still require an explicit option when a product has multiple variants.
        if (!selectedVariant && keys.length) throw new Error(`Selected option for ${product.name} is no longer available`);
      }
      if (selectedVariant && Number(selectedVariant.stock || 0) < quantity) throw new Error(`Only ${selectedVariant.stock || 0} of the selected option for ${product.name} remain`);
      const regularPrice = Number(selectedVariant?.price ?? product.price);
      const variantDiscount = Number(selectedVariant?.discountedPrice);
      const productDiscountApplies = !selectedVariant || selectedVariant.price == null || regularPrice === Number(product.price);
      const salePrice = Number.isFinite(variantDiscount) && variantDiscount > 0 && variantDiscount < regularPrice
        ? variantDiscount
        : productDiscountApplies && Number(product.discountedPrice) > 0 && Number(product.discountedPrice) < regularPrice ? Number(product.discountedPrice) : regularPrice;
      const unitPrice = salePrice;
      const variantSnapshot = selectedVariant ? {
        variantId: selectedVariant._id, groupKey: selectedVariant.groupKey, label: selectedVariant.label, color: selectedVariant.color, colorCode: selectedVariant.colorCode,
        size: selectedVariant.size, material: selectedVariant.material, unit: selectedVariant.unit, value: selectedVariant.value,
        sku: selectedVariant.sku, variantPrice: unitPrice, images: selectedVariant.images || []
      } : variant;
      orderItems.push({ productId: product._id, name: product.name, price: unitPrice, quantity, variant: variantSnapshot, image: selectedVariant?.images?.[0] || product.images?.[0] || "" });
      itemsPrice += unitPrice * quantity;
    }

    let discountPrice = 0;
    let coupon = null;
    const normalizedCode = String(couponCode || "").trim().toLowerCase();
    if (normalizedCode) {
      coupon = await Coupon.findOne({ code: normalizedCode, isActive: true, startsAt: { $lte: new Date() }, expiresAt: { $gte: new Date() } });
      if (!coupon) return sendResponse(res, 400, false, "Coupon is invalid, inactive or expired");
      if (coupon.usageLimit > 0 && coupon.usedBy.length >= coupon.usageLimit) return sendResponse(res, 400, false, "Coupon usage limit has been reached");
      if (coupon.usedBy.some((id) => String(id) === req.user.id)) return sendResponse(res, 400, false, "You have already used this coupon");
      if (itemsPrice < coupon.minOrderPrice) return sendResponse(res, 400, false, `Minimum order amount of ₹${coupon.minOrderPrice} required`);
      discountPrice = coupon.discountType === "percentage" ? itemsPrice * coupon.discountValue / 100 : coupon.discountValue;
      discountPrice = Math.min(Number(discountPrice.toFixed(2)), itemsPrice);
      usedCouponCode = coupon.code;
    }

    // Reserve stock only after validating the cart and coupon.
    for (const item of orderItems) {
      const selectedVariantId = item.variant?.variantId;
      const updated = await Product.findOneAndUpdate(
        {
          _id: item.productId, isActive: true, isAvailable: true, stock: { $gte: item.quantity },
          ...(selectedVariantId ? { variants: { $elemMatch: { _id: selectedVariantId, stock: { $gte: item.quantity } } } } : {})
        },
        { $inc: { stock: -item.quantity, ...(selectedVariantId ? { "variants.$.stock": -item.quantity } : {}) } },
        { new: true }
      );
      if (!updated) throw new Error(`Insufficient stock for ${item.name}`);
      await recordInventoryMovement({ productId: item.productId, variantId: selectedVariantId || null, sku: item.variant?.sku || '', movementType: 'ORDER_RESERVED', quantityDelta: -Number(item.quantity), previousStock: Number(updated.stock || 0) + Number(item.quantity), newStock: Number(updated.stock || 0), note: 'Stock reserved at checkout' });
      stockUpdates.push({ productId: item.productId, quantity: item.quantity, variant: item.variant });
    }

    const settings = await StoreSetting.find({ key: { $in: ["freeShippingThreshold", "shippingFee"] } }).lean();
    const config = Object.fromEntries(settings.map((item) => [item.key, item.value]));
    const freeShippingAt = Number(config.freeShippingThreshold ?? FREE_SHIPPING_AT);
    const shippingFee = Number(config.shippingFee ?? SHIPPING_FEE);
    const taxableAmount = Math.max(0, itemsPrice - discountPrice);
    const taxPrice = 0;
    const shippingPrice = taxableAmount >= freeShippingAt ? 0 : shippingFee;
    const totalPrice = Number((taxableAmount + taxPrice + shippingPrice).toFixed(2));

    // Only attach a campaign that was genuinely active when checkout started.
    let attributedCampaignId = null;
    if (mongoose.isValidObjectId(campaignId)) {
      const activeCampaign = await Campaign.exists({
        _id: campaignId,
        status: "Active",
        startDate: { $lte: new Date() },
        endDate: { $gte: new Date() },
      });
      if (activeCampaign) attributedCampaignId = campaignId;
    }

    createdOrder = await Order.create({
      user: req.user.id, cartId: cart._id, campaignId: attributedCampaignId, orderItems, shippingAddress, paymentMethod,
      statusTimeline: [{ status: "PENDING", note: "Order placed", changedBy: req.user.id, changedAt: new Date() }],
      itemsPrice: Number(itemsPrice.toFixed(2)), discountPrice, couponCode: usedCouponCode,
      taxPrice, shippingPrice, totalPrice,
    });

    if (coupon) {
      await Coupon.updateOne({ _id: coupon._id }, { $addToSet: { usedBy: req.user.id } });
      couponUsed = true;
    }
    cart.status = "checkedout";
    await cart.save();
    // COD is converted when the order is placed. Online orders are converted only after verified payment.
    if (createdOrder.paymentMethod === "COD" && createdOrder.campaignId) {
      try { await recordCampaignConversion(createdOrder); }
      catch (metricError) { console.error("Campaign conversion tracking failed:", metricError.message); }
    }
    if (createdOrder.paymentMethod === "COD") await notifyOrderStatus(createdOrder, "PENDING", "");
    return sendResponse(res, 201, true, "Order created successfully", createdOrder);
  } catch (error) {
    if (createdOrder?._id) await Order.findByIdAndDelete(createdOrder._id);
    if (couponUsed && usedCouponCode) await Coupon.updateOne({ code: usedCouponCode }, { $pull: { usedBy: req.user.id } });
    await restoreStock(stockUpdates);
    return sendResponse(res, 400, false, error.message || "Unable to create order");
  }
};

export const cancelOrder = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) return sendResponse(res, 404, false, "Order not found");
    if (String(order.user) !== req.user.id && !ADMIN_ROLES.includes(req.user.role)) return sendResponse(res, 403, false, "Not authorized to cancel this order");
    const previousStatus = order.orderStatus;
    const result = await cancelOrderRecord(order);
    if (result.error) return sendResponse(res, 400, false, result.error);
    await notifyOrderStatus(result.order, "CANCELLED", previousStatus, req.user.role === "customer" ? "customer" : "store");
    return sendResponse(res, 200, true, "Order cancelled successfully", result.order);
  } catch (error) { return sendResponse(res, 500, false, error.message); }
};

export const updateOrderStatus = async (req, res) => {
  try {
    const { orderStatus } = req.body;
    if (!ORDER_STATUSES.includes(orderStatus)) return sendResponse(res, 400, false, "Invalid order status");
    const order = await Order.findById(req.params.id);
    if (!order) return sendResponse(res, 404, false, "Order not found");
    const previousStatus = order.orderStatus;
    if (orderStatus === "CANCELLED") {
      const result = await cancelOrderRecord(order);
      if (result.error) return sendResponse(res, 400, false, result.error);
      await notifyOrderStatus(result.order, "CANCELLED", previousStatus, req.user.role === "customer" ? "customer" : "store");
      return sendResponse(res, 200, true, "Order cancelled successfully", result.order);
    }
    if (order.orderStatus === "CANCELLED") return sendResponse(res, 400, false, "A cancelled order cannot be reopened");
    if (order.paymentMethod === "ONLINE" && !order.isPaid) return sendResponse(res, 400, false, "Online payment is not confirmed for this order yet");
    if (statusRank(orderStatus) < statusRank(order.orderStatus)) return sendResponse(res, 400, false, "Order status cannot move backwards");
    const now = new Date();
    order.orderStatus = orderStatus;
    const dateField = STATUS_DATE_FIELDS[orderStatus];
    if (dateField && !order[dateField]) order[dateField] = now;
    order.isDelivered = orderStatus === "DELIVERED";
    if (order.isDelivered && order.paymentMethod === "COD" && !order.isPaid) { order.isPaid = true; order.paidAt = now; order.paymentResult = { id: `COD-${order._id}`, status: "COD_COLLECTED", update_time: now.toISOString() }; }
    order.statusTimeline.push({ status: orderStatus, note: String(req.body.note || "").slice(0, 500), changedBy: req.user.id, changedAt: now });
    await order.save();
    await notifyOrderStatus(order, orderStatus, previousStatus, req.user.role === "customer" ? "customer" : "store");
    return sendResponse(res, 200, true, "Order status updated successfully", order);
  } catch (error) { return sendResponse(res, 400, false, error.message); }
};

export const getMyOrders = async (req, res) => {
  try {
    const orders = await Order.find({ user: req.user.id }).sort({ createdAt: -1 });
    return sendResponse(res, 200, true, "My orders fetched successfully", orders);
  } catch (error) { return sendResponse(res, 500, false, error.message); }
};

/**
 * Cancels online-payment orders that were never paid (customer closed the browser, lost
 * internet, ...) so their reserved stock and coupon go back to the shop.
 * An order is cancelled ONLY when Razorpay confirms there is no captured/authorized payment
 * for it; if Razorpay cannot be asked, the order is left alone and retried on the next run.
 */
export const expireStaleOnlineOrders = async ({ olderThanMinutes = 30 } = {}) => {
  const cutoff = new Date(Date.now() - olderThanMinutes * 60 * 1000);
  const stale = await Order.find({ paymentMethod: "ONLINE", isPaid: false, orderStatus: "PENDING", createdAt: { $lt: cutoff } }).limit(50);
  let cancelled = 0;
  for (const order of stale) {
    try {
      const payments = await Payment.find({ orderId: order._id, gatewayOrderId: { $exists: true, $ne: null } });
      if (payments.length) {
        if (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET) continue;
        const razor = new Razorpay({ key_id: process.env.RAZORPAY_KEY_ID, key_secret: process.env.RAZORPAY_KEY_SECRET });
        let paidSomewhere = false;
        for (const payment of payments) {
          const result = await razor.orders.fetchPayments(payment.gatewayOrderId);
          if ((result?.items || []).some((item) => ["captured", "authorized"].includes(item.status))) { paidSomewhere = true; break; }
        }
        if (paidSomewhere) continue;
      }
      const previousStatus = order.orderStatus;
      const result = await cancelOrderRecord(order);
      if (result.error) continue;
      cancelled += 1;
      await notifyOrderStatus(result.order, "CANCELLED", previousStatus, "store");
    } catch (error) {
      console.error("Stale order cleanup failed for", String(order._id), error.message);
    }
  }
  return cancelled;
};
