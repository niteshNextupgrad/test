import Payment from "../models/payment.model.js";
import Order from "../models/order.model.js";
import crypto from "crypto";
import { sendResponse } from "../controllers/auth.controller.js";

//Get all payments (Admin) or user payments
export const getPayments = async (req, res) => {
  try {
    const query = req.user.role === "admin" ? {} : { userId: req.user.id };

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
    if (payment.userId._id.toString() !== req.user.id && req.user.role !== "admin") {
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
    const { orderId, amount, currency, paymentMethod, paymentGateway, gatewayOrderId, billingAddress, shippingAddress } = req.body;

    const order = await Order.findById(orderId);
    if (!order) {
      return sendResponse(res, 404, false, "Order not found");
    }

    // Check ownership
    if (order.user.toString() !== req.user.id && req.user.role !== "admin") {
      return sendResponse(res, 403, false, "Not authorized for this order");
    }

    // Razorpay integration
    if (paymentGateway === "RAZORPAY") {
      // Create Razorpay order
      const razor = require("razorpay")({
        key_id: process.env.RAZORPAY_KEY_ID || "rzp_test_key_id",
        key_secret: process.env.RAZORPAY_KEY_SECRET || "rzp_test_key_secret",
      });

      const amountInPaise = amount * 100; // Razorpay expects amount in paise

      const orderObj = await razor.orders.create({
        amount: amountInPaise,
        currency: currency || "INR",
        receipt: `order_${orderId}_${Date.now()}`,
        payment_capture: 1,
      });

      // Create payment record with Razorpay order ID
      const payment = await Payment.create({
        userId: req.user.id,
        orderId,
        amount,
        currency: currency || "INR",
        paymentMethod,
        paymentGateway: "RAZORPAY",
        gatewayOrderId: orderObj.id,
        billingAddress,
        shippingAddress,
        status: "PENDING",
      });

      return sendResponse(res, 201, true, "Razorpay order created", {
        razorOrderId: orderObj.id,
        amount: amountInPaise,
        key: process.env.RAZORPAY_KEY_ID,
      });
    }

    // For other gateways (or no gateway specified), create basic payment record
    const payment = await Payment.create({
      userId: req.user.id,
      orderId,
      amount,
      currency: currency || "INR",
      paymentMethod,
      paymentGateway: paymentGateway || "RAZORPAY",
      gatewayOrderId: gatewayOrderId || "",
      billingAddress,
      shippingAddress
    });

    return sendResponse(res, 201, true, "Payment record created successfully", payment);
  } catch (error) {
    return sendResponse(res, 500, false, error.message);
  }
};

//Update payment status (Webhook handler)
export const updatePaymentStatus = async (req, res) => {
  try {
    const { status, gatewayPaymentId } = req.body;

    const payment = await Payment.findById(req.params.id);
    if (!payment) {
      return sendResponse(res, 404, false, "Payment not found");
    }

    payment.status = status;
    if (gatewayPaymentId) {
      payment.gatewayPaymentId = gatewayPaymentId;
    }

    // RAZORPAY SIGNATURE VERIFICATION - Prevents fake payments
    if (payment.paymentGateway === "RAZORPAY" && razorpay_order_id && razorpay_payment_id && razorpay_signature) {
      const shasum = crypto.createHmac("sha256", process.env.RAZORPAY_KEY_SECRET || "razorpay_secret");
      shasum.update(razorpay_order_id + "|" + razorpay_payment_id);
      const digest = shasum.digest("hex");

      if (digest === razorpay_signature) {
        payment.razorpay_signature = razorpay_signature;
        payment.razorpay_order_id = razorpay_order_id;
        payment.razorpay_payment_id = razorpay_payment_id;
      } else {
        return sendResponse(res, 400, false, "Invalid Razorpay signature - potential fraud detected");
      }
    }

    await payment.save();

    // Update order payment status if payment successful
    if (status === "SUCCESS") {
      const order = await Order.findById(payment.orderId);
      if (order) {
        order.isPaid = true;
        order.paidAt = Date.now();
        order.paymentResult = {
          id: gatewayPaymentId,
          status,
          update_time: new Date().toISOString(),
          email_address: req.user.email
        };
        await order.save();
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
