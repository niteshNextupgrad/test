import mongoose from 'mongoose';
import crypto from 'crypto';
import { sendNewsletterEmail } from '../utils/email.service.js';
import Razorpay from 'razorpay';
import ReturnRequest from '../models/return-request.model.js';
import Refund from '../models/refund.model.js';
import AuditLog from '../models/audit-log.model.js';
import StoreSetting from '../models/store-setting.model.js';
import NewsletterSubscriber from '../models/newsletter-subscriber.model.js';
import RolePermission from '../models/role-permission.model.js';
import Order from '../models/order.model.js';
import Product from '../models/product.model.js';
import Payment from '../models/payment.model.js';
import { recordInventoryMovement } from '../services/inventory.service.js';
import { createUserNotification } from '../services/notification.service.js';

const ok = (res, data, message = 'Success', status = 200) => res.status(status).json({ success: true, message, data });
const fail = (res, status, message) => res.status(status).json({ success: false, message });
const validId = (id) => mongoose.isValidObjectId(id);

// Customer return requests
export const createReturnRequest = async (req, res) => {
  try {
    const { orderId, items, reason, description = '', images = [] } = req.body;
    if (!validId(orderId) || !Array.isArray(items) || !items.length) return fail(res, 400, 'Choose an order and at least one item');
    if (!['Damaged', 'Defective', 'Wrong item', 'Not as described', 'Size or fit', 'Other'].includes(reason)) return fail(res, 400, 'Select a valid return reason');
    const order = await Order.findOne({ _id: orderId, user: req.user.id });
    if (!order) return fail(res, 404, 'Order not found');
    const returnSetting = await StoreSetting.findOne({ key: 'returnWindowDays' }).lean();
    const returnWindowDays = Number(returnSetting?.value ?? 30);
    if (order.orderStatus !== 'DELIVERED' || !order.deliveredAt || Date.now() - new Date(order.deliveredAt).getTime() > returnWindowDays * 86400000) return fail(res, 400, `Returns are available within ${returnWindowDays} days of delivery`);

    // Count quantities already committed to non-rejected returns per exact order line.
    const previous = await ReturnRequest.find({ order: order._id, user: req.user.id, status: { $in: ['REQUESTED', 'APPROVED', 'RECEIVED', 'REFUNDED'] } }).lean();
    const alreadyRequested = new Map();
    for (const request of previous) for (const line of request.items || []) {
      const index = Number.isInteger(line.orderItemIndex) ? line.orderItemIndex : order.orderItems.findIndex((entry) => String(entry.productId) === String(line.productId));
      if (index >= 0) alreadyRequested.set(index, (alreadyRequested.get(index) || 0) + Number(line.quantity || 0));
    }
    const normalized = [];
    const requestedTotals = new Map();
    for (const requested of items) {
      const index = Number(requested.orderItemIndex);
      if (!Number.isInteger(index) || index < 0 || index >= order.orderItems.length) return fail(res, 400, 'A selected order item is invalid');
      const purchased = order.orderItems[index];
      if (requested.productId && String(purchased.productId) !== String(requested.productId)) return fail(res, 400, 'Selected order item does not match this purchase');
      const quantity = Number(requested.quantity);
      if (!Number.isInteger(quantity) || quantity < 1) return fail(res, 400, 'Requested return quantity is invalid');
      const totalQuantity = (requestedTotals.get(index) || 0) + quantity;
      const remaining = Number(purchased.quantity) - (alreadyRequested.get(index) || 0);
      if (totalQuantity > remaining) return fail(res, 400, `Return quantity exceeds the remaining returnable quantity for ${purchased.name}`);
      requestedTotals.set(index, totalQuantity);
      const existingLine = normalized.find((line) => line.orderItemIndex === index);
      if (existingLine) existingLine.quantity += quantity;
      else normalized.push({ orderItemIndex: index, productId: purchased.productId, name: purchased.name, variant: purchased.variant || {}, quantity, unitPrice: purchased.price });
    }
    const item = await ReturnRequest.create({ order: order._id, user: req.user.id, items: normalized, reason, description: String(description).slice(0, 2000), images: Array.isArray(images) ? images.filter((url) => /^https:\/\//i.test(url)).slice(0, 5) : [] });
    return ok(res, item, 'Return request submitted', 201);
  } catch (error) { return fail(res, 500, error.message); }
};
export const getMyReturnRequests = async (req, res) => {
  try { return ok(res, await ReturnRequest.find({ user: req.user.id }).populate('order', 'totalPrice orderStatus createdAt').sort({ createdAt: -1 })); }
  catch (error) { return fail(res, 500, error.message); }
};

// Customer refund requests
export const createRefundRequest = async (req, res) => {
  try {
    const { orderId, reason } = req.body;
    if (!validId(orderId) || !String(reason || '').trim()) return fail(res, 400, 'Order and refund reason are required');
    const order = await Order.findOne({ _id: orderId, user: req.user.id });
    if (!order) return fail(res, 404, 'Order not found');
    if (!order.isPaid) return fail(res, 400, 'Only paid orders can be refunded');
    if (order.orderStatus !== 'CANCELLED') return fail(res, 400, 'For delivered orders, submit a return request first. Refunds are calculated after the return is approved and received.');
    const requestedAmount = Number(order.totalPrice || 0);
    if (requestedAmount <= 0) return fail(res, 400, 'This order has no refundable balance');
    const activeReturn = await ReturnRequest.findOne({ order: order._id, status: { $in: ['REQUESTED', 'APPROVED', 'RECEIVED'] } });
    if (activeReturn) return fail(res, 409, 'A return request is already open for this order. Wait for its review before requesting a separate refund.');
    const prior = await Refund.find({ order: order._id, status: { $in: ['REQUESTED', 'APPROVED', 'PROCESSING', 'PROCESSED'] } });
    const alreadyCommitted = prior.reduce((sum, item) => sum + item.amount, 0);
    if (alreadyCommitted + requestedAmount > order.totalPrice + 0.001) return fail(res, 409, 'Requested amount exceeds the remaining refundable balance');
    const payment = await Payment.findOne({ orderId: order._id, status: 'SUCCESS' }).sort({ createdAt: -1 });
    const refund = await Refund.create({ order: order._id, user: req.user.id, payment: payment?._id, amount: requestedAmount, reason: String(reason).trim().slice(0, 1000), method: payment?.paymentGateway === 'RAZORPAY' ? 'RAZORPAY' : 'MANUAL' });
    return ok(res, refund, 'Refund request submitted', 201);
  } catch (error) { return fail(res, 500, error.message); }
};
export const getMyRefundRequests = async (req, res) => {
  try { return ok(res, await Refund.find({ user: req.user.id }).populate('order', 'totalPrice orderStatus').sort({ createdAt: -1 })); }
  catch (error) { return fail(res, 500, error.message); }
};

// Admin returns and refunds
export const adminGetReturns = async (_req, res) => { try { return ok(res, await ReturnRequest.find().populate('user', 'name email').populate('order', 'totalPrice orderStatus').sort({ createdAt: -1 })); } catch (e) { return fail(res, 500, e.message); } };
export const adminUpdateReturn = async (req, res) => {
  try {
    const item = await ReturnRequest.findById(req.params.id);
    if (!item) return fail(res, 404, 'Return request not found');
    const { status, adminNote = '' } = req.body;
    const transitions = { REQUESTED: ['APPROVED', 'REJECTED'], APPROVED: ['RECEIVED'], RECEIVED: [], REJECTED: [], REFUNDED: [] };
    if (!transitions[item.status]?.includes(status)) return fail(res, 400, `Cannot change return from ${item.status} to ${status}`);
    if (status === 'RECEIVED') {
      for (const line of item.items) {
        const variantId = line.variant?.variantId;
        const exists = variantId && validId(variantId)
          ? await Product.exists({ _id: line.productId, 'variants._id': variantId })
          : await Product.exists({ _id: line.productId });
        if (!exists) return fail(res, 409, `Cannot receive ${line.name}: its product or selected variant no longer exists`);
      }
    }
    item.status = status; item.adminNote = String(adminNote).slice(0, 2000); item.decidedBy = req.user.id;
    if (status === 'APPROVED' || status === 'REJECTED') item.decidedAt = new Date();
    if (status === 'RECEIVED') {
      item.receivedAt = new Date();
      const existing = await Refund.findOne({ returnRequest: item._id });
      if (!existing) {
        const order = await Order.findById(item.order);
        const payment = await Payment.findOne({ orderId: item.order, status: 'SUCCESS' }).sort({ createdAt: -1 });
        const gross = item.items.reduce((sum, line) => sum + line.unitPrice * line.quantity, 0);
        const orderSubtotal = Number(order?.itemsPrice || gross);
        const proportionalDiscount = orderSubtotal > 0 ? Math.min(gross, gross * (Number(order?.discountPrice || 0) / orderSubtotal)) : 0;
        const taxableReturn = Math.max(0, gross - proportionalDiscount);
        const amount = Number(taxableReturn.toFixed(2));
        if (amount <= 0) return fail(res, 400, 'This returned item has no refundable amount after discounts');
        await Refund.create({ order: item.order, user: item.user, returnRequest: item._id, payment: payment?._id, amount, reason: `Return refund: ${item.reason}`, method: payment?.paymentGateway === 'RAZORPAY' ? 'RAZORPAY' : 'MANUAL' });
      }
    }
    await item.save();
    if (status === 'RECEIVED') {
      for (const line of item.items) {
        const variantId = line.variant?.variantId;
        if (variantId && validId(variantId)) {
          const updated = await Product.updateOne(
            { _id: line.productId, 'variants._id': variantId },
            { $inc: { 'variants.$.stock': line.quantity, stock: line.quantity } }
          );
          if (!updated.matchedCount) return fail(res, 409, `Could not restore variant stock for ${line.name}; verify the product variant before completing this return`);
          const refreshed = await Product.findById(line.productId).select('stock').lean();
          await recordInventoryMovement({ productId: line.productId, variantId, sku: line.variant?.sku || '', movementType: 'RETURN_RESTOCKED', quantityDelta: Number(line.quantity), newStock: Number(refreshed?.stock || 0), note: 'Returned item restocked', reference: String(item._id), actor: req.user.id });
        } else {
          const updated = await Product.findByIdAndUpdate(line.productId, { $inc: { stock: line.quantity } }, { new: true }).select('stock').lean();
          await recordInventoryMovement({ productId: line.productId, movementType: 'RETURN_RESTOCKED', quantityDelta: Number(line.quantity), newStock: Number(updated?.stock || 0), note: 'Returned item restocked', reference: String(item._id), actor: req.user.id });
        }
      }
    }
    await createUserNotification({ userId: item.user, title: `Return ${status.toLowerCase()}`, message: status === 'RECEIVED' ? 'Your returned items were received. A refund request has been created for processing.' : `Your return request status is now ${status.toLowerCase()}.`, link: '/profile/orders', dedupeKey: `return:${item._id}:status:${status}` });
    return ok(res, item, status === 'RECEIVED' ? 'Items received, stock restored and refund request created for processing' : 'Return updated');
  } catch (e) { return fail(res, 500, e.message); }
};
export const adminGetRefunds = async (_req, res) => { try { return ok(res, await Refund.find().populate('user', 'name email').populate('order', 'totalPrice orderStatus').populate('payment', 'gatewayPaymentId paymentGateway').populate('returnRequest').sort({ createdAt: -1 })); } catch (e) { return fail(res, 500, e.message); } };
export const adminUpdateRefund = async (req, res) => {
  try {
    const refund = await Refund.findById(req.params.id).populate('payment');
    if (!refund) return fail(res, 404, 'Refund not found');
    const { action, adminNote = '', reference = '' } = req.body;
    if (action === 'approve') {
      if (refund.status !== 'REQUESTED') return fail(res, 400, 'Only requested refunds can be approved');
      refund.status = 'APPROVED'; refund.adminNote = String(adminNote).slice(0, 2000); await refund.save();
      await createUserNotification({ userId: refund.user, title: 'Refund approved', message: 'Your refund request has been approved and is awaiting processing.', link: '/profile/orders', dedupeKey: `refund:${refund._id}:approved` });
      return ok(res, refund, 'Refund approved. Process it when ready.');
    }
    if (action === 'retry') {
      if (refund.status !== 'FAILED') return fail(res, 400, 'Only failed refunds can be retried');
      refund.status = 'APPROVED'; refund.adminNote = String(adminNote).slice(0, 2000); await refund.save();
      await createUserNotification({ userId: refund.user, title: 'Refund retry started', message: 'Your previously failed refund has been queued for another processing attempt.', link: '/profile/orders', dedupeKey: `refund:${refund._id}:retry:${Date.now()}` });
      return ok(res, refund, 'Refund is ready to be processed again');
    }
    if (action === 'reject') {
      if (refund.status !== 'REQUESTED' && refund.status !== 'APPROVED') return fail(res, 400, 'This refund cannot be rejected now');
      refund.status = 'REJECTED'; refund.adminNote = String(adminNote).slice(0, 2000); refund.processedBy = req.user.id; await refund.save();
      await createUserNotification({ userId: refund.user, title: 'Refund request update', message: 'Your refund request was rejected. Open your order details or contact support for more information.', link: '/profile/orders', dedupeKey: `refund:${refund._id}:rejected` });
      return ok(res, refund, 'Refund rejected');
    }
    if (action !== 'process' || refund.status !== 'APPROVED') return fail(res, 400, 'Approve the refund before processing it');
    refund.status = 'PROCESSING'; await refund.save();
    try {
      let finalStatus = 'PROCESSED';
      if (refund.method === 'RAZORPAY') {
        const payment = refund.payment || await Payment.findById(refund.payment);
        if (!payment?.gatewayPaymentId || !process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET) throw new Error('Verified Razorpay payment or gateway credentials are missing');
        const razorpay = new Razorpay({ key_id: process.env.RAZORPAY_KEY_ID, key_secret: process.env.RAZORPAY_KEY_SECRET });
        const result = await razorpay.payments.refund(payment.gatewayPaymentId, { amount: Math.round(refund.amount * 100), notes: { refundId: String(refund._id), orderId: String(refund.order) } });
        refund.gatewayRefundId = result.id;
        finalStatus = result.status === 'processed' ? 'PROCESSED' : 'PROCESSING';
      } else {
        if (String(reference).trim().length < 3) throw new Error('For COD/manual refunds, enter the bank/UPI payout reference before marking it processed');
        refund.reference = String(reference).trim().slice(0, 120);
      }
      refund.status = finalStatus; refund.processedBy = req.user.id; refund.processedAt = finalStatus === 'PROCESSED' ? new Date() : null; refund.adminNote = String(adminNote).slice(0, 2000); await refund.save();
      if (finalStatus === 'PROCESSED') {
        const orderRecord = await Order.findById(refund.order);
        const processedTotal = await Refund.aggregate([{ $match: { order: refund.order, status: 'PROCESSED' } }, { $group: { _id: null, total: { $sum: '$amount' } } }]);
        if (refund.payment && processedTotal[0]?.total >= Number(orderRecord?.totalPrice || 0) - 0.01) await Payment.updateOne({ _id: refund.payment._id || refund.payment }, { $set: { status: 'REFUNDED' } });
        if (refund.returnRequest) await ReturnRequest.updateOne({ _id: refund.returnRequest }, { $set: { status: 'REFUNDED' } });
      }
      await createUserNotification({ userId: refund.user, title: finalStatus === 'PROCESSED' ? 'Refund processed' : 'Refund processing', message: finalStatus === 'PROCESSED' ? `Your refund of ₹${Number(refund.amount).toLocaleString('en-IN')} has been processed.` : 'Your refund has been submitted to the payment provider and is awaiting settlement.', link: '/profile/orders', dedupeKey: `refund:${refund._id}:${finalStatus.toLowerCase()}` });
      return ok(res, refund, finalStatus === 'PROCESSED' ? 'Refund processed successfully' : 'Refund submitted to Razorpay and is awaiting settlement');
    } catch (gatewayError) {
      refund.status = 'FAILED'; refund.adminNote = `${String(adminNote).slice(0, 1500)} ${gatewayError.message}`.trim(); refund.processedBy = req.user.id; await refund.save();
      await createUserNotification({ userId: refund.user, title: 'Refund processing failed', message: 'We could not complete your refund yet. Our store team can retry the payment.', link: '/profile/orders', dedupeKey: `refund:${refund._id}:failed:${Date.now()}` });
      return fail(res, 502, `Refund processing failed: ${gatewayError.message}`);
    }
  } catch (e) { return fail(res, 500, e.message); }
};

// Audit logs
export const getAuditLogs = async (req, res) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1); const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 30));
    const filter = {}; if (req.query.actor) filter.actor = req.query.actor; if (req.query.resource) filter.resource = req.query.resource;
    const [items, total] = await Promise.all([AuditLog.find(filter).populate('actor', 'name email').sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit), AuditLog.countDocuments(filter)]);
    return ok(res, { items, total, page, pages: Math.ceil(total / limit) });
  } catch (e) { return fail(res, 500, e.message); }
};

// Editable non-secret store settings
const DEFAULT_SETTINGS = [
  ['storeName', 'MyStore', 'Store name', 'general'], ['supportEmail', '', 'Support email', 'contact'],
  ['supportPhone', '', 'Support phone', 'contact'], ['currency', 'INR', 'Currency', 'commerce'],
  ['shippingFee', 99, 'Shipping fee', 'commerce'], ['freeShippingThreshold', 500, 'Free shipping threshold', 'commerce'],
  ['returnWindowDays', 30, 'Return window (days)', 'commerce'],
  ['maintenanceMode', false, 'Maintenance mode', 'general'], ['allowGuestNewsletter', true, 'Allow newsletter subscriptions', 'marketing'],
  ['allowCustomerThemeToggle', true, 'Allow customers to change site appearance', 'storefront'],
];
export const getStoreSettings = async (_req, res) => {
  try {
    await Promise.all(DEFAULT_SETTINGS.map(([key, value, label, group]) => StoreSetting.updateOne({ key }, { $setOnInsert: { value, label, group } }, { upsert: true })));
    const items = await StoreSetting.find({ key: { $in: DEFAULT_SETTINGS.map(([key]) => key) } }).sort({ group: 1, label: 1 });
    return ok(res, Object.fromEntries(items.map(({ key, value }) => [key, value])));
  } catch (e) { return fail(res, 500, e.message); }
};
export const updateStoreSettings = async (req, res) => {
  try {
    const allowed = new Map(DEFAULT_SETTINGS.map(([key, , label, group]) => [key, { label, group }]));
    const updates = req.body?.settings;
    if (!updates || typeof updates !== 'object' || Array.isArray(updates)) return fail(res, 400, 'Settings object is required');
    for (const [key, value] of Object.entries(updates)) {
      const meta = allowed.get(key); if (!meta) return fail(res, 400, `Setting ${key} is not editable`);
      if (['shippingFee', 'freeShippingThreshold', 'returnWindowDays'].includes(key) && (!Number.isFinite(Number(value)) || Number(value) < 0 || (key === 'returnWindowDays' && (!Number.isInteger(Number(value)) || Number(value) < 1 || Number(value) > 365)))) return fail(res, 400, `Invalid value for ${key}`);
      if (['storeName', 'supportEmail', 'supportPhone'].includes(key) && typeof value !== 'string') return fail(res, 400, `Invalid value for ${key}`);
      if (key === 'supportEmail' && value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return fail(res, 400, 'Support email is invalid');
      if (key === 'storeName' && (!value.trim() || value.length > 80)) return fail(res, 400, 'Store name must contain 1-80 characters');
      if (['maintenanceMode', 'allowGuestNewsletter', 'allowCustomerThemeToggle'].includes(key) && typeof value !== 'boolean') return fail(res, 400, `Invalid value for ${key}`);
      if (key === 'currency' && value !== 'INR') return fail(res, 400, 'Only INR is currently supported by the checkout and payment gateway');
      await StoreSetting.updateOne({ key }, { $set: { value, ...meta, updatedBy: req.user.id } }, { upsert: true });
    }
    return getStoreSettings(req, res);
  } catch (e) { return fail(res, 500, e.message); }
};

// Newsletter subscriptions
export const subscribeNewsletter = async (req, res) => {
  try {
    const newsletterSetting = await StoreSetting.findOne({ key: 'allowGuestNewsletter' }).lean();
    if (newsletterSetting?.value === false) return fail(res, 403, 'Newsletter subscriptions are currently disabled');
    const email = String(req.body.email || '').trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail(res, 400, 'Enter a valid email address');
    let item = await NewsletterSubscriber.findOne({ email });
    if (!item) item = await NewsletterSubscriber.create({ email, unsubscribeToken: crypto.randomBytes(24).toString('hex'), status: 'subscribed', source: 'website' });
    else { item.status = 'subscribed'; item.subscribedAt = new Date(); item.unsubscribedAt = null; if (!item.unsubscribeToken) item.unsubscribeToken = crypto.randomBytes(24).toString('hex'); await item.save(); }
    return ok(res, { email: item.email, status: item.status }, 'Subscription saved', 201);
  } catch (e) { return fail(res, 500, e.message); }
};
export const unsubscribeNewsletter = async (req, res) => {
  try { const item = await NewsletterSubscriber.findOneAndUpdate({ unsubscribeToken: req.params.token }, { $set: { status: 'unsubscribed', unsubscribedAt: new Date() } }, { new: true }); if (!item) return fail(res, 404, 'Unsubscribe link is invalid or expired'); return ok(res, { email: item.email, status: item.status }, 'You have been unsubscribed'); }
  catch (e) { return fail(res, 500, e.message); }
};
export const adminGetNewsletter = async (_req, res) => { try { return ok(res, await NewsletterSubscriber.find().select('-unsubscribeToken').sort({ createdAt: -1 })); } catch (e) { return fail(res, 500, e.message); } };
export const adminSendNewsletter = async (req, res) => {
  try {
    const subject = String(req.body.subject || '').trim(); const message = String(req.body.message || '').trim();
    if (subject.length < 3 || subject.length > 150 || message.length < 10 || message.length > 10000) return fail(res, 400, 'Subject (3-150 chars) and message (10-10000 chars) are required');
    const subscribers = await NewsletterSubscriber.find({ status: 'subscribed' }).select('email unsubscribeToken').lean();
    if (!subscribers.length) return fail(res, 400, 'There are no active subscribers');
    if (!process.env.SMTP_USER || !process.env.SMTP_PASS) return fail(res, 503, 'SMTP_USER and SMTP_PASS must be configured before sending newsletters');
    let sent = 0; const failed = [];
    for (let i = 0; i < subscribers.length; i += 10) {
      const batch = subscribers.slice(i, i + 10);
      const results = await Promise.all(batch.map(async (subscriber) => {
        const result = await sendNewsletterEmail({ email: subscriber.email, subject, message, unsubscribeUrl: `${process.env.FRONTEND_URL || 'http://localhost:3000'}/newsletter/unsubscribe/${subscriber.unsubscribeToken}` });
        if (result.success) sent += 1; else failed.push({ email: subscriber.email, error: result.message });
      }));
    }
    return ok(res, { total: subscribers.length, sent, failed: failed.length, failures: failed.slice(0, 20) }, 'Newsletter delivery completed');
  } catch (e) { return fail(res, 500, e.message); }
};
export const adminDeleteNewsletter = async (req, res) => { try { const item = await NewsletterSubscriber.findByIdAndDelete(req.params.id); if (!item) return fail(res, 404, 'Subscriber not found'); return ok(res, null, 'Subscriber deleted'); } catch (e) { return fail(res, 500, e.message); } };

// Custom admin role lifecycle. Built-in and superadmin roles are protected.
const BUILT_IN_ROLES = ['admin', 'superadmin', 'product_manager', 'order_manager', 'support_staff', 'marketing_manager'];
const ALL_ROLE_PERMISSIONS = ['dashboard.view', 'products.manage', 'categories.manage', 'brands.manage', 'inventory.manage', 'orders.manage', 'customers.manage', 'reviews.manage', 'returns.manage', 'refunds.manage', 'campaigns.manage', 'banners.manage', 'newsletter.manage', 'coupons.manage', 'reports.view', 'settings.manage', 'payments.manage'];
export const createAdminRole = async (req, res) => {
  try {
    const name = String(req.body?.role || '').trim().toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
    const label = String(req.body?.label || '').trim();
    const permissions = req.body?.permissions || ['dashboard.view'];
    if (!/^[a-z][a-z0-9_]{2,39}$/.test(name) || BUILT_IN_ROLES.includes(name) || !label || label.length > 60) return fail(res, 400, 'Use a unique role key and a display name (2-60 characters)');
    if (!Array.isArray(permissions) || permissions.some(p => !ALL_ROLE_PERMISSIONS.includes(p))) return fail(res, 400, 'Invalid permissions');
    if (await RolePermission.exists({ role: name })) return fail(res, 409, 'Role already exists');
    const item = await RolePermission.create({ role: name, label, isSystem: false, isActive: true, permissions: [...new Set(permissions)], updatedBy: req.user.id });
    return ok(res, item, 'Role created', 201);
  } catch (e) { return fail(res, 500, e.message); }
};
export const renameAdminRole = async (req, res) => {
  try {
    const item = await RolePermission.findOne({ role: req.params.role });
    if (!item || ['admin', 'superadmin'].includes(item.role)) return fail(res, 404, 'Protected administrator role cannot be renamed');
    const label = String(req.body?.label || '').trim();
    if (label.length < 2 || label.length > 60) return fail(res, 400, 'Role name must be 2-60 characters');
    item.label = label; item.updatedBy = req.user.id; await item.save(); return ok(res, item, 'Role name updated');
  } catch (e) { return fail(res, 500, e.message); }
};
export const deleteAdminRole = async (req, res) => {
  try {
    const role = String(req.params.role || '').toLowerCase();
    const item = await RolePermission.findOne({ role });
    if (!item || ['admin', 'superadmin'].includes(role)) return fail(res, 404, 'Protected administrator role cannot be deleted');
    const UserModel = (await import('../models/user.model.js')).default;
    const assigned = await UserModel.countDocuments({ role });
    if (assigned) return fail(res, 409, `This role is assigned to ${assigned} account(s). Reassign those users before deleting it.`, { assigned });
    item.isActive = false; item.updatedBy = req.user.id; await item.save(); return ok(res, null, 'Role deleted. It is now inactive and cannot be assigned.');
  } catch (e) { return fail(res, 500, e.message); }
};

// Role permission matrix (superadmin only for mutation)
export const getRolePermissions = async (_req, res) => {
  try {
    const defaults = {
      admin: ['dashboard.view', 'products.manage', 'categories.manage', 'brands.manage', 'orders.manage', 'customers.manage', 'reviews.manage', 'returns.manage', 'refunds.manage', 'campaigns.manage', 'banners.manage', 'newsletter.manage', 'reports.view', 'settings.manage', 'payments.manage'],
      product_manager: ['dashboard.view', 'products.manage', 'categories.manage', 'brands.manage', 'inventory.manage'],
      order_manager: ['dashboard.view', 'orders.manage', 'returns.manage', 'refunds.manage', 'customers.manage', 'payments.manage'],
      support_staff: ['dashboard.view', 'customers.manage', 'orders.manage', 'returns.manage', 'refunds.manage', 'reviews.manage'],
      marketing_manager: ['dashboard.view', 'campaigns.manage', 'banners.manage', 'newsletter.manage', 'coupons.manage', 'reports.view'],
    };
    const items = await Promise.all(Object.entries(defaults).map(async ([role, permissions]) => { let item = await RolePermission.findOne({ role }); if (!item) item = await RolePermission.create({ role, permissions, label: role.replaceAll('_', ' ').replace(/\b\w/g, c => c.toUpperCase()), isSystem: true, isActive: true }); return item; }));
    const custom = await RolePermission.find({ role: { $nin: Object.keys(defaults) }, isActive: true }).sort({ label: 1 });
    return ok(res, [...items.filter(item => item.isActive !== false), ...custom]);
  } catch (e) { return fail(res, 500, e.message); }
};
export const updateRolePermissions = async (req, res) => {
  try {
    const { role, permissions } = req.body;
    const allowedRoles = ['admin', 'product_manager', 'order_manager', 'support_staff', 'marketing_manager'];
    const allowedPermissions = ['dashboard.view', 'products.manage', 'categories.manage', 'brands.manage', 'inventory.manage', 'orders.manage', 'customers.manage', 'reviews.manage', 'returns.manage', 'refunds.manage', 'campaigns.manage', 'banners.manage', 'newsletter.manage', 'coupons.manage', 'reports.view', 'settings.manage', 'payments.manage'];
    if (!Array.isArray(permissions) || permissions.some((p) => !allowedPermissions.includes(p)) || !(await RolePermission.exists({ role, isActive: { $ne: false } }))) return fail(res, 400, 'Invalid role or permission list');
    const item = await RolePermission.findOneAndUpdate({ role }, { $set: { permissions: [...new Set(permissions)], updatedBy: req.user.id } }, { new: true, upsert: true });
    return ok(res, item, 'Role permissions updated');
  } catch (e) { return fail(res, 500, e.message); }
};

export const getMyRolePermissions = async (req, res) => {
  try {
    if (req.user.role === 'superadmin') return ok(res, ['*']);
    const item = await RolePermission.findOne({ role: req.user.role }).select('permissions').lean();
    const fallback = { admin: ['dashboard.view', 'products.manage', 'categories.manage', 'brands.manage', 'orders.manage', 'customers.manage', 'reviews.manage', 'returns.manage', 'refunds.manage', 'campaigns.manage', 'banners.manage', 'newsletter.manage', 'reports.view', 'settings.manage', 'coupons.manage', 'inventory.manage', 'payments.manage'], product_manager: ['dashboard.view', 'products.manage', 'categories.manage', 'brands.manage', 'inventory.manage'], order_manager: ['dashboard.view', 'orders.manage', 'returns.manage', 'refunds.manage', 'customers.manage', 'payments.manage'], support_staff: ['dashboard.view', 'customers.manage', 'orders.manage', 'returns.manage', 'refunds.manage', 'reviews.manage'], marketing_manager: ['dashboard.view', 'campaigns.manage', 'banners.manage', 'newsletter.manage', 'coupons.manage', 'reports.view'] };
    return ok(res, item?.permissions || fallback[req.user.role] || []);
  } catch (e) { return fail(res, 500, e.message); }
};
