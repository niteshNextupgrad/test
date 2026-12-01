import Order from "../models/order.model.js";
import Cart from "../models/cart.model.js";
import Product from "../models/product.model.js";
import { sendResponse } from "../controllers/auth.controller.js";

//Get all orders (Admin) or user orders
export const getOrders = async (req, res) => {
  try {
    const query = req.user.role === "admin" ? {} : { user: req.user.id };

    const orders = await Order.find(query)
      .populate("user", "name email")
      .sort({ createdAt: -1 });

    return sendResponse(res, 200, true, "Orders fetched successfully", orders);
  } catch (error) {
    return sendResponse(res, 500, false, error.message);
  }
};

//Get single order
export const getOrder = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id).populate("user", "name email");

    if (!order) {
      return sendResponse(res, 404, false, "Order not found");
    }

    // Check ownership
    if (order.user._id.toString() !== req.user.id && req.user.role !== "admin") {
      return sendResponse(res, 403, false, "Not authorized to view this order");
    }

    return sendResponse(res, 200, true, "Order fetched successfully", order);
  } catch (error) {
    return sendResponse(res, 500, false, error.message);
  }
};

//Create order from cart
export const createOrder = async (req, res) => {
  try {
    const { shippingAddress, paymentMethod } = req.body;

    const cart = await Cart.findOne({ userId: req.user.id, status: "active" })
      .populate("items.productId");

    if (!cart || cart.items.length === 0) {
      return sendResponse(res, 400, false, "Cart is empty");
    }

    // Validate all stock first before making any changes
    for (const item of cart.items) {
      const product = item.productId;
      if (!product || !product.isAvailable) {
        return sendResponse(res, 400, false, `Product ${product?.name || item.productId} is not available`);
      }
      if (product.stock < item.quantity) {
        return sendResponse(res, 400, false, `Insufficient stock for ${product.name}. Available: ${product.stock}`);
      }
    }

    // Calculate prices
    let itemsPrice = 0;
    const orderItems = [];
    const stockUpdates = []; // Track stock changes for rollback

    orderItems.push({
      productId: product._id,
      name: product.name,
      price: product.price,
      quantity: item.quantity,
      variant: item.variant || {},
      image: product.images?.[0] || ""
    });

    itemsPrice += product.price * item.quantity;

    // Track stock update for rollback
    stockUpdates.push({ productId: product._id, quantity: item.quantity, originalStock: product.stock });

    // Reduce stock
    product.stock -= item.quantity;
    await product.save();

    const taxPrice = itemsPrice * 0.18; // 18% GST
    const shippingPrice = itemsPrice > 500 ? 0 : 50;
    const totalPrice = itemsPrice + taxPrice + shippingPrice;

    let order;
    try {
      order = await Order.create({
        user: req.user.id,
        orderItems,
        shippingAddress,
        paymentMethod,
        itemsPrice,
        taxPrice,
        shippingPrice,
        totalPrice
      });
    } catch (orderError) {
      // Rollback stock if order creation fails
      for (const update of stockUpdates) {
        const product = await Product.findById(update.productId);
        if (product) {
          product.stock = update.originalStock;
          await product.save();
        }
      }
      throw orderError;
    }

    // Mark cart as checked out
    cart.status = "checkedout";
    await cart.save();

    return sendResponse(res, 201, true, "Order created successfully", order);
  } catch (error) {
    return sendResponse(res, 500, false, error.message);
  }
};

// Cancel order (User or Admin)
export const cancelOrder = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) {
      return sendResponse(res, 404, false, "Order not found");
    }

    // Check ownership (only order owner or admin can cancel)
    if (order.user._id.toString() !== req.user.id && req.user.role !== "admin") {
      return sendResponse(res, 403, false, "Not authorized to cancel this order");
    }

    // Check if order can be cancelled (only if not shipped/delivered)
    if (order.orderStatus === "DELIVERED" || order.orderStatus === "REFUNDED") {
      return sendResponse(res, 400, false, "Order cannot be cancelled - already delivered or refunded");
    }

    // If order is already partially processed, initiate refund
    if (order.orderStatus === "CONFIRMED" || order.orderStatus === "SHIPPED") {
      // Initiate refund to original payment method
      // In production, this would call payment gateway refund API
      order.orderStatus = "CANCELLED";
      order.isCancelled = true;
      order.cancelledAt = Date.now();

      // If payment was made, mark as refunded
      if (order.isPaid) {
        order.paymentStatus = "REFUNDED";
      }
    } else {
      // For pending/confirmed orders, just cancel
      order.orderStatus = "CANCELLED";
      order.isCancelled = true;
      order.cancelledAt = Date.now();
    }

    const updatedOrder = await order.save();

    // Restore product stock
    for (const item of order.orderItems) {
      const product = await Product.findById(item.productId);
      if (product) {
        product.stock += item.quantity;
        await product.save();
      }
    }

    return sendResponse(res, 200, true, "Order cancelled successfully", updatedOrder);
  } catch (error) {
    return sendResponse(res, 500, false, error.message);
  }
};

//Update order status (Admin/Seller)
export const updateOrderStatus = async (req, res) => {
  try {
    const { orderStatus } = req.body;

    const order = await Order.findById(req.params.id);
    if (!order) {
      return sendResponse(res, 404, false, "Order not found");
    }

    order.orderStatus = orderStatus;

    if (orderStatus === "DELIVERED") {
      order.isDelivered = true;
      order.deliveredAt = Date.now();
    }

    const updatedOrder = await order.save();
    return sendResponse(res, 200, true, "Order status updated successfully", updatedOrder);
  } catch (error) {
    return sendResponse(res, 500, false, error.message);
  }
};

//Get my orders
export const getMyOrders = async (req, res) => {
  try {
    const orders = await Order.find({ user: req.user.id })
      .sort({ createdAt: -1 });

    return sendResponse(res, 200, true, "My orders fetched successfully", orders);
  } catch (error) {
    return sendResponse(res, 500, false, error.message);
  }
};