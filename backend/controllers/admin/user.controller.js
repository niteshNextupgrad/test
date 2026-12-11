import User from "../../models/user.model.js";
import Order from "../../models/order.model.js";
import Address from "../../models/address.model.js";
import { escapeRegex } from "../../utils/regex.js";

const ADMIN_ROLES = ["admin", "superadmin", "product_manager", "order_manager", "support_staff", "marketing_manager"];
const send = (res, status, success, message, data = null) => res.status(status).json({ success, message, data });

export const getUsers = async (req, res) => {
  try {
    const { search = "", role = "", page = 1, limit = 20 } = req.query;
    const filter = {};
    if (role) filter.role = role;
    if (String(search).trim()) filter.$or = [
      { name: { $regex: escapeRegex(search), $options: "i" } },
      { email: { $regex: escapeRegex(search), $options: "i" } },
    ];
    const safePage = Math.max(1, Number(page) || 1);
    const safeLimit = Math.min(100, Math.max(1, Number(limit) || 20));
    const [users, total] = await Promise.all([
      User.find(filter).select("name email role mobile isVerified createdAt").sort({ createdAt: -1 }).skip((safePage - 1) * safeLimit).limit(safeLimit),
      User.countDocuments(filter),
    ]);
    return res.json({ success: true, data: users, total, page: safePage, pages: Math.ceil(total / safeLimit) });
  } catch (error) { return send(res, 500, false, error.message); }
};

export const getUser = async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select("name email role mobile isVerified createdAt");
    if (!user) return send(res, 404, false, "User not found");
    return send(res, 200, true, "User fetched successfully", user);
  } catch (error) { return send(res, 400, false, "Invalid user ID"); }
};

export const updateUser = async (req, res) => {
  try {
    const { name, email, role, isVerified } = req.body;
    if (req.params.id === req.user.id && role && role !== req.user.role) return send(res, 400, false, "You cannot change your own role");
    if (role && !["customer", "seller", ...ADMIN_ROLES].includes(role)) {
      const RolePermission = (await import("../../models/role-permission.model.js")).default;
      if (!(await RolePermission.exists({ role, isActive: { $ne: false } }))) return send(res, 400, false, "Invalid or inactive user role");
    }
    const user = await User.findById(req.params.id);
    if (!user) return send(res, 404, false, "User not found");
    if (user.role === "superadmin" && role && role !== "superadmin") return send(res, 403, false, "A superadmin account cannot be demoted here");
    if (name !== undefined) {
      const value = String(name).trim();
      if (value.length < 2 || value.length > 60) return send(res, 400, false, "Name must be between 2 and 60 characters");
      user.name = value;
    }
    if (email !== undefined) {
      const value = String(email).trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return send(res, 400, false, "Invalid email address");
      const exists = await User.findOne({ email: value, _id: { $ne: user._id } });
      if (exists) return send(res, 409, false, "Email address is already in use");
      user.email = value;
    }
    if (role) user.role = role;
    if (typeof isVerified === "boolean") user.isVerified = isVerified;
    await user.save();
    return send(res, 200, true, "User updated successfully", { _id: user._id, name: user.name, email: user.email, role: user.role, mobile: user.mobile, isVerified: user.isVerified, createdAt: user.createdAt });
  } catch (error) { return send(res, 500, false, error.message); }
};

export const deleteUser = async (req, res) => {
  try {
    if (req.params.id === req.user.id) return send(res, 400, false, "You cannot delete your own account");
    const user = await User.findById(req.params.id);
    if (!user) return send(res, 404, false, "User not found");
    if (user.role === "superadmin") return send(res, 403, false, "A superadmin account cannot be deleted here");
    const linkedOrders = await Order.countDocuments({ user: user._id });
    if (linkedOrders > 0) return send(res, 409, false, "This account has order history. Block the account instead of deleting it to preserve transaction records.");
    await user.deleteOne();
    return send(res, 200, true, "User deleted successfully");
  } catch (error) { return send(res, 500, false, error.message); }
};


export const getCustomers = async (req, res) => {
  try {
    const { search = "", page = 1, limit = 100 } = req.query;
    const filter = { role: "customer" };
    if (String(search).trim()) filter.$or = [
      { name: { $regex: escapeRegex(search), $options: "i" } },
      { email: { $regex: escapeRegex(search), $options: "i" } },
      { mobile: { $regex: escapeRegex(search), $options: "i" } },
    ];
    const safePage = Math.max(1, Number(page) || 1);
    const safeLimit = Math.min(100, Math.max(1, Number(limit) || 100));
    const [users, total] = await Promise.all([
      User.find(filter).select("name email role mobile isVerified isBlocked createdAt").sort({ createdAt: -1 }).skip((safePage - 1) * safeLimit).limit(safeLimit),
      User.countDocuments(filter),
    ]);
    const ids = users.map((item) => item._id);
    const [orderStats, addresses] = await Promise.all([
      Order.aggregate([{ $match: { user: { $in: ids } } }, { $group: { _id: "$user", orders: { $sum: 1 }, totalSpent: { $sum: "$totalPrice" } } }]),
      Address.find({ user: { $in: ids } }).select("user city").sort({ isDefault: -1 }),
    ]);
    const orderMap = new Map(orderStats.map((item) => [String(item._id), item]));
    const addressMap = new Map();
    for (const address of addresses) if (!addressMap.has(String(address.user))) addressMap.set(String(address.user), address.city);
    const data = users.map((item) => {
      const stats = orderMap.get(String(item._id)) || { orders: 0, totalSpent: 0 };
      return { ...item.toObject(), orders: stats.orders, totalSpent: stats.totalSpent, city: addressMap.get(String(item._id)) || "—", status: item.isBlocked ? "Blocked" : item.isVerified ? "Active" : "Inactive" };
    });
    return res.json({ success: true, data, total, page: safePage, pages: Math.ceil(total / safeLimit) });
  } catch (error) { return send(res, 500, false, error.message); }
};

export const updateCustomerStatus = async (req, res) => {
  try {
    const customer = await User.findOne({ _id: req.params.id, role: "customer" });
    if (!customer) return send(res, 404, false, "Customer not found");
    if (typeof req.body.isBlocked !== "boolean") return send(res, 400, false, "isBlocked must be true or false");
    customer.isBlocked = req.body.isBlocked;
    await customer.save();
    return send(res, 200, true, "Customer status updated", { _id: customer._id, isBlocked: customer.isBlocked, status: customer.isBlocked ? "Blocked" : customer.isVerified ? "Active" : "Inactive" });
  } catch (error) { return send(res, 500, false, error.message); }
};

export const getCustomerSupportDetails = async (req, res) => {
  try {
    const customer = await User.findOne({ _id: req.params.id, role: "customer" }).select("name email mobile avatar isVerified isBlocked createdAt updatedAt").lean();
    if (!customer) return send(res, 404, false, "Customer not found");
    const [orders, addresses, returns, refunds, reviews] = await Promise.all([
      Order.find({ user: customer._id }).select("orderItems totalPrice orderStatus paymentMethod isPaid paidAt createdAt deliveredAt shippingAddress statusTimeline").sort({ createdAt: -1 }).limit(100).lean(),
      Address.find({ user: customer._id }).sort({ isDefault: -1, createdAt: -1 }).lean(),
      (await import("../../models/return-request.model.js")).default.find({ user: customer._id }).populate("order", "totalPrice orderStatus").sort({ createdAt: -1 }).lean(),
      (await import("../../models/refund.model.js")).default.find({ user: customer._id }).populate("order", "totalPrice orderStatus").sort({ createdAt: -1 }).lean(),
      (await import("../../models/review.model.js")).default.find({ user: customer._id }).sort({ createdAt: -1 }).limit(50).lean(),
    ]);
    return send(res, 200, true, "Customer support profile loaded", { customer, orders, addresses, returns, refunds, reviews, summary: { orderCount: orders.length, totalSpent: orders.filter(o => o.isPaid === true && o.orderStatus !== "CANCELLED").reduce((sum, o) => sum + Number(o.totalPrice || 0), 0) } });
  } catch (error) { return send(res, 400, false, error.message || "Unable to load customer details"); }
};

export const updateCustomerDetails = async (req, res) => {
  try {
    const customer = await User.findOne({ _id: req.params.id, role: "customer" });
    if (!customer) return send(res, 404, false, "Customer not found");
    const { name, email, mobile, isVerified, isBlocked } = req.body || {};
    if (name !== undefined) { const v = String(name).trim(); if (v.length < 2 || v.length > 60) return send(res, 400, false, "Name must be 2-60 characters"); customer.name = v; }
    if (email !== undefined) { const v = String(email).trim().toLowerCase(); if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) return send(res, 400, false, "Enter a valid email"); if (await User.exists({ email: v, _id: { $ne: customer._id } })) return send(res, 409, false, "Email is already in use"); customer.email = v; }
    if (mobile !== undefined) { const v = String(mobile).trim(); if (v && !/^[+0-9()\s-]{7,20}$/.test(v)) return send(res, 400, false, "Enter a valid phone number"); customer.mobile = v; }
    if (typeof isVerified === "boolean") customer.isVerified = isVerified;
    if (typeof isBlocked === "boolean") customer.isBlocked = isBlocked;
    await customer.save();
    return send(res, 200, true, "Customer updated", { _id: customer._id, name: customer.name, email: customer.email, mobile: customer.mobile, isVerified: customer.isVerified, isBlocked: customer.isBlocked });
  } catch (error) { return send(res, 500, false, error.message); }
};
