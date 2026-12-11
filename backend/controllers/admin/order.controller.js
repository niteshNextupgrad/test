import mongoose from "mongoose";
import Order from "../../models/order.model.js";
import Product from "../../models/product.model.js";
import User from "../../models/user.model.js";
import { notifyOrderStatus } from "../../services/notification.service.js";
import { escapeRegex } from "../../utils/regex.js";

const STATUSES = ["PENDING", "CONFIRMED", "PROCESSING", "PACKED", "SHIPPED", "OUT_FOR_DELIVERY", "DELIVERED", "CANCELLED"];
const STATUS_DATE_FIELDS = { CONFIRMED: "confirmedAt", PROCESSING: "processingAt", PACKED: "packedAt", SHIPPED: "shippedAt", OUT_FOR_DELIVERY: "outForDeliveryAt", DELIVERED: "deliveredAt" };
const restoreOrderStock = async (items = []) => Promise.all(items.map((item) => {
  const quantity = Number(item.quantity || 0);
  const update = { $inc: { stock: quantity } };
  const options = item.variant?.variantId ? { arrayFilters: [{ "variant._id": item.variant.variantId }] } : {};
  if (item.variant?.variantId) update.$inc["variants.$[variant].stock"] = quantity;
  return Product.updateOne({ _id: item.productId }, update, options);
}));

export const getOrders = async (req, res) => {
  try {
    const { page = 1, limit = 10, status = "", user = "", search = "" } = req.query;
    const filter = {};
    if (status) {
      if (!STATUSES.includes(status)) return res.status(400).json({ success: false, message: "Invalid order status filter" });
      filter.orderStatus = status;
    }
    if (user && mongoose.isValidObjectId(user)) filter.user = user;
    if (String(search).trim()) {
      const matchingUsers = await User.find({ $or: [{ name: { $regex: escapeRegex(search), $options: "i" } }, { email: { $regex: escapeRegex(search), $options: "i" } }] }).select("_id");
      const or = [{ user: { $in: matchingUsers.map((item) => item._id) } }];
      if (mongoose.isValidObjectId(String(search).trim())) or.push({ _id: String(search).trim() });
      filter.$or = or;
    }
    const safePage = Math.max(1, Number(page) || 1);
    const safeLimit = Math.min(100, Math.max(1, Number(limit) || 10));
    const [orders, total] = await Promise.all([
      Order.find(filter).populate("user", "name email").sort({ createdAt: -1 }).skip((safePage - 1) * safeLimit).limit(safeLimit),
      Order.countDocuments(filter),
    ]);
    return res.json({ success: true, data: orders, count: orders.length, total, page: safePage, pages: Math.ceil(total / safeLimit) });
  } catch (error) { return res.status(500).json({ success: false, message: error.message }); }
};

export const getOrder = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ success: false, message: "Invalid order ID" });
    const order = await Order.findById(req.params.id).populate("user", "name email mobile");
    if (!order) return res.status(404).json({ success: false, message: "Order not found" });
    return res.json({ success: true, data: order });
  } catch (error) { return res.status(500).json({ success: false, message: error.message }); }
};

export const updateOrderStatus = async (req, res) => {
  try {
    const { orderStatus } = req.body;
    if (!STATUSES.includes(orderStatus)) return res.status(400).json({ success: false, message: "Invalid order status" });
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ success: false, message: "Order not found" });

    const previousStatus = order.orderStatus;
    if (orderStatus === "CANCELLED") {
      if (order.orderStatus === "CANCELLED") return res.status(400).json({ success: false, message: "Order is already cancelled" });
      if (["SHIPPED", "OUT_FOR_DELIVERY", "DELIVERED"].includes(order.orderStatus)) return res.status(400).json({ success: false, message: "A shipped or out-for-delivery order cannot be cancelled" });
      if (order.isPaid) return res.status(400).json({ success: false, message: "This order is paid. Process a verified refund before cancelling it." });
      order.orderStatus = "CANCELLED";
      order.isCancelled = true;
      order.cancelledAt = new Date();
      order.statusTimeline.push({ status: "CANCELLED", note: String(req.body.note || "Order cancelled by administrator").slice(0, 500), changedBy: req.user.id, changedAt: order.cancelledAt });
      await order.save();
      await restoreOrderStock(order.orderItems);
      await notifyOrderStatus(order, "CANCELLED", previousStatus, "store");
    } else {
      if (order.orderStatus === "CANCELLED") return res.status(400).json({ success: false, message: "A cancelled order cannot be reopened" });
      if (STATUSES.indexOf(orderStatus) < STATUSES.indexOf(order.orderStatus)) return res.status(400).json({ success: false, message: "Order status cannot move backwards" });
      const now = new Date();
      order.orderStatus = orderStatus;
      const dateField = STATUS_DATE_FIELDS[orderStatus];
      if (dateField && !order[dateField]) order[dateField] = now;
      order.isDelivered = orderStatus === "DELIVERED";
      if (order.isDelivered && order.paymentMethod === "COD" && !order.isPaid) { order.isPaid = true; order.paidAt = now; order.paymentResult = { id: `COD-${order._id}`, status: "COD_COLLECTED", update_time: now.toISOString() }; }
      order.statusTimeline.push({ status: orderStatus, note: String(req.body.note || "").slice(0, 500), changedBy: req.user.id, changedAt: now });
      await order.save();
      await notifyOrderStatus(order, orderStatus, previousStatus, "store");
    }
    return res.json({ success: true, data: order, message: "Order status updated successfully" });
  } catch (error) { return res.status(500).json({ success: false, message: error.message }); }
};
