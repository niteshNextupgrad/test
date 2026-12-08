import Payment from "../models/payment.model.js";
import Order from "../models/order.model.js";
import Refund from "../models/refund.model.js";
import crypto from "crypto";
import Razorpay from "razorpay";
import { sendResponse } from "../controllers/auth.controller.js";
import { createUserNotification } from "../services/notification.service.js";
import { recordCampaignConversion } from "../services/campaign-tracking.service.js";

const ADMIN_ROLES = ["admin", "superadmin", "product_manager", "order_manager", "support_staff", "marketing_manager"];

//Get all payments (Admin) or user payments
export const getPayments = async (req, res) => {
  try {
    const query = ADMIN_ROLES.includes(req.user.role) ? {} : { userId: req.user.id };

    const payments = await Payment.find(query)
      .populate("userId", "name email")
      .populate("orderId", "totalPrice orderStatus")
      .sort({ createdAt: -1 });

    return sendResponse(res, 200, true, "Payments fetched successfully", payments);
  } catch (error) {
    return sendResponse(res, 500, false, error.message);
  }
};

//Get single payment
export const getPayment = async (req, res) => {
  try {
    const payment = await Payment.findById(req.params.id)
      .populate("userId", "name email")
      .populate("orderId");

    if (!payment) {
      return sendResponse(res, 404, false, "Payment not found");
    }

    // Check ownership
    if (payment.userId._id.toString() !== req.user.id && !ADMIN_ROLES.includes(req.user.role)) {
      return sendResponse(res, 403, false, "Not authorized to view this payment");
    }

    return sendResponse(res, 200, true, "Payment fetched successfully", payment);
  } catch (error) {
    return sendResponse(res, 500, false, error.message);
  }
};

//Create payment record
export const createPayment = async (req, res) => {
  try {
    const { orderId, paymentGateway = "RAZORPAY" } = req.body;
    const order = await Order.findById(orderId);
    if (!order) return sendResponse(res, 404, false, "Order not found");
    if (String(order.user) !== req.user.id) return sendResponse(res, 403, false, "Not authorized for this order");
    if (order.paymentMethod !== "ONLINE") return sendResponse(res, 400, false, "This order is not an online payment order");
    if (order.isPaid || order.orderStatus === "CANCELLED") return sendResponse(res, 400, false, "This order cannot be paid");
    if (paymentGateway !== "RAZORPAY") return sendResponse(res, 400, false, "Unsupported payment gateway");
    if (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET) {
      return sendResponse(res, 503, false, "Razorpay is not configured on the server");
    }
    const razor = new Razorpay({ key_id: process.env.RAZORPAY_KEY_ID, key_secret: process.env.RAZORPAY_KEY_SECRET });
    const amountInPaise = Math.round(Number(order.totalPrice) * 100);
    const orderObj = await razor.orders.create({ amount: amountInPaise, currency: "INR", receipt: `order_${orderId}_${Date.now()}`, payment_capture: 1 });
    const payment = await Payment.create({
      userId: req.user.id, orderId, amount: order.totalPrice, currency: "INR", paymentMethod: "ONLINE",
      paymentGateway: "RAZORPAY", gatewayOrderId: orderObj.id, shippingAddress: order.shippingAddress, status: "PENDING",
    });
    return sendResponse(res, 201, true, "Razorpay order created", {
      paymentId: payment._id, razorOrderId: orderObj.id, amount: amountInPaise, currency: "INR", key: process.env.RAZORPAY_KEY_ID,
    });
  } catch (error) { return sendResponse(res, 500, false, error.message); }
};

// Customer-safe Razorpay verification. A customer can verify only their own pending payment.
export const verifyRazorpayPayment = async (req, res) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;
    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature || !process.env.RAZORPAY_KEY_SECRET) {
      return sendResponse(res, 400, false, "Razorpay verification details are required");
    }
    const payment = await Payment.findOne({ gatewayOrderId: razorpay_order_id, userId: req.user.id });
    if (!payment) return sendResponse(res, 404, false, "Payment not found");
    if (payment.status === "SUCCESS") return sendResponse(res, 200, true, "Payment already verified", payment);
    const expected = crypto.createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`).digest("hex");
    const expectedBuffer = Buffer.from(expected);
    const receivedBuffer = Buffer.from(String(razorpay_signature));
    if (expectedBuffer.length !== receivedBuffer.length || !crypto.timingSafeEqual(expectedBuffer, receivedBuffer)) {
      return sendResponse(res, 400, false, "Invalid Razorpay signature");
    }
    const order = await Order.findOne({ _id: payment.orderId, user: req.user.id });
    if (!order || order.orderStatus === "CANCELLED") return sendResponse(res, 400, false, "Order is no longer payable");
    payment.gatewayPaymentId = razorpay_payment_id;
    payment.status = "SUCCESS";
    await payment.save();
    order.isPaid = true;
    order.paidAt = new Date();
    order.paymentResult = { id: razorpay_payment_id, status: "SUCCESS", update_time: new Date().toISOString() };
    await order.save();
    if (order.campaignId) await recordCampaignConversion(order);
    await createUserNotification({ userId: order.user, title: "Payment successful", message: "Your payment was successful and your order has been placed.", link: `/profile/orders/${order._id}`, orderId: order._id, dedupeKey: `order:${order._id}:payment-success` });
    return sendResponse(res, 200, true, "Payment verified successfully", { payment, order });
  } catch (error) { return sendResponse(res, 500, false, error.message); }
};

//Update payment status (Webhook handler)
export const updatePaymentStatus = async (req, res) => {
  try {
    const { status, gatewayPaymentId, razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;
    const allowedStatuses = ["PENDING", "SUCCESS", "FAILED", "REFUNDED"];
    if (!allowedStatuses.includes(status)) {
      return sendResponse(res, 400, false, "Invalid payment status");
    }
    if (status === "REFUNDED") {
      return sendResponse(res, 501, false, "Gateway refund processing is not configured. Do not mark a payment refunded manually.");
    }

    const payment = await Payment.findById(req.params.id);
    if (!payment) return sendResponse(res, 404, false, "Payment not found");

    if (payment.paymentGateway === "RAZORPAY" && status === "SUCCESS") {
      if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature || !process.env.RAZORPAY_KEY_SECRET) {
        return sendResponse(res, 400, false, "Razorpay verification details are required");
      }
      if (razorpay_order_id !== payment.gatewayOrderId) {
        return sendResponse(res, 400, false, "Razorpay order does not match this payment");
      }
      const expected = crypto.createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
        .update(`${razorpay_order_id}|${razorpay_payment_id}`)
        .digest("hex");
      const expectedBuffer = Buffer.from(expected);
      const receivedBuffer = Buffer.from(String(razorpay_signature));
      if (expectedBuffer.length !== receivedBuffer.length || !crypto.timingSafeEqual(expectedBuffer, receivedBuffer)) {
        return sendResponse(res, 400, false, "Invalid Razorpay signature");
      }
      payment.gatewayPaymentId = razorpay_payment_id;
    } else if (gatewayPaymentId) {
      payment.gatewayPaymentId = gatewayPaymentId;
    }

    payment.status = status;
    await payment.save();

    if (status === "SUCCESS") {
      const order = await Order.findById(payment.orderId);
      if (order) {
        order.isPaid = true;
        order.paidAt = new Date();
        order.paymentResult = {
          id: payment.gatewayPaymentId || gatewayPaymentId || "",
          status,
          update_time: new Date().toISOString(),
        };
        await order.save();
        if (order.campaignId) await recordCampaignConversion(order);
      }
    }


    return sendResponse(res, 200, true, "Payment status updated successfully", payment);
  } catch (error) {
    return sendResponse(res, 500, false, error.message);
  }
};

//Get my payments
export const getMyPayments = async (req, res) => {
  try {
    const payments = await Payment.find({ userId: req.user.id })
      .populate("orderId", "totalPrice orderStatus")
      .sort({ createdAt: -1 });

    return sendResponse(res, 200, true, "My payments fetched successfully", payments);
  } catch (error) {
    return sendResponse(res, 500, false, error.message);
  }
};


// Razorpay webhook: verifies the raw-body signature and reconciles payment/refund status if the browser callback is missed.
export const razorpayWebhook = async (req, res) => {
  try {
    const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
    const signature = req.get('x-razorpay-signature') || '';
    if (!secret || !req.rawBody || !signature) return res.status(503).json({ success: false, message: 'Razorpay webhook is not configured' });
    const expected = crypto.createHmac('sha256', secret).update(req.rawBody).digest('hex');
    const a = Buffer.from(expected); const b = Buffer.from(signature);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return res.status(401).json({ success: false, message: 'Invalid webhook signature' });
    const event = req.body?.event;
    if (event === 'payment.captured') {
      const entity = req.body?.payload?.payment?.entity;
      if (entity?.order_id) {
        const payment = await Payment.findOne({ gatewayOrderId: entity.order_id });
        if (payment && payment.status !== 'REFUNDED') {
          payment.gatewayPaymentId = entity.id; payment.status = 'SUCCESS'; await payment.save();
          const order = await Order.findById(payment.orderId);
          if (order?.orderStatus === 'CANCELLED') {
            let refund = await Refund.findOne({ order: order._id, reason: 'Automatic refund: payment captured after order cancellation' });
            if (!refund) {
              refund = await Refund.create({ order: order._id, user: payment.userId, payment: payment._id, amount: order.totalPrice, reason: 'Automatic refund: payment captured after order cancellation', idempotencyKey: `late-capture:${order._id}`, method: 'RAZORPAY', status: 'APPROVED' });
              try {
                const razorpay = new Razorpay({ key_id: process.env.RAZORPAY_KEY_ID, key_secret: process.env.RAZORPAY_KEY_SECRET });
                const result = await razorpay.payments.refund(entity.id, { amount: Math.round(order.totalPrice * 100), notes: { refundId: String(refund._id), orderId: String(order._id) } });
                refund.gatewayRefundId = result.id; refund.status = result.status === 'processed' ? 'PROCESSED' : 'PROCESSING'; refund.processedAt = refund.status === 'PROCESSED' ? new Date() : null; await refund.save();
                if (refund.status === 'PROCESSED') await Payment.updateOne({ _id: payment._id }, { $set: { status: 'REFUNDED' } });
              } catch (refundError) { refund.status = 'FAILED'; refund.adminNote = refundError.message; await refund.save(); }
            }
          } else if (order) {
            await Order.updateOne({ _id: order._id }, { $set: { isPaid: true, paidAt: new Date(), paymentResult: { id: entity.id, status: 'SUCCESS', update_time: new Date().toISOString() } } });
            if (order.campaignId) await recordCampaignConversion(order);
            await createUserNotification({ userId: order.user, title: "Payment successful", message: "Your payment was successful and your order has been placed.", link: `/profile/orders/${order._id}`, orderId: order._id, dedupeKey: `order:${order._id}:payment-success` });
          }
        }
      }
    } else if (event === 'payment.failed') {
      const entity = req.body?.payload?.payment?.entity;
      if (entity?.order_id) await Payment.updateOne({ gatewayOrderId: entity.order_id, status: 'PENDING' }, { $set: { status: 'FAILED', gatewayPaymentId: entity.id || '' } });
    } else if (event === 'refund.processed' || event === 'refund.failed') {
      const entity = req.body?.payload?.refund?.entity;
      if (entity?.id) {
        const refund = await Refund.findOne({ gatewayRefundId: entity.id });
        if (refund) {
          refund.status = event === 'refund.processed' ? 'PROCESSED' : 'FAILED';
          refund.processedAt = event === 'refund.processed' ? new Date() : null;
          await refund.save();
          if (event === 'refund.processed') {
            if (refund.returnRequest) await (await import('../models/return-request.model.js')).default.updateOne({ _id: refund.returnRequest }, { $set: { status: 'REFUNDED' } });
            const order = await Order.findById(refund.order);
            const total = await Refund.aggregate([{ $match: { order: refund.order, status: 'PROCESSED' } }, { $group: { _id: null, total: { $sum: '$amount' } } }]);
            if (refund.payment && total[0]?.total >= Number(order?.totalPrice || 0) - 0.01) await Payment.updateOne({ _id: refund.payment }, { $set: { status: 'REFUNDED' } });
          }
        }
      }
    }
    return res.status(200).json({ success: true, received: true });
  } catch (error) { console.error('Razorpay webhook error:', error.message); return res.status(500).json({ success: false, message: 'Webhook processing failed' }); }
};
