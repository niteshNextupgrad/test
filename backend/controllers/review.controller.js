import Review from "../models/review.model.js";
import Product from "../models/product.model.js";
import Order from "../models/order.model.js";
import { sendResponse } from "../controllers/auth.controller.js";

//Get reviews for a product
// @route   GET /api/reviews/product/:productId
// @access  Public
export const getProductReviews = async (req, res) => {
  try {
    const reviews = await Review.find({ product: req.params.productId, moderationStatus: "APPROVED" })
      .select("rating title comment createdAt user sellerReply sellerReplyAt")
      .populate("user", "name avatar")
      .sort({ createdAt: -1 });

    return sendResponse(res, 200, true, "Reviews fetched successfully", reviews);
  } catch (error) {
    return sendResponse(res, 500, false, error.message);
  }
};

//Create review
// @route   POST /api/reviews
// @access  Private
export const createReview = async (req, res) => {
  try {
    const { productId, orderId, orderItemIndex, rating, title, comment } = req.body;

    const product = await Product.findById(productId);
    if (!product) {
      return sendResponse(res, 404, false, "Product not found");
    }

    if (!orderId || !Number.isInteger(Number(orderItemIndex))) return sendResponse(res, 400, false, "A delivered order is required to review a product");
    const order = await Order.findOne({ _id: orderId, user: req.user.id });
    const isDelivered = Boolean(order && order.orderStatus !== "CANCELLED" && !order.isCancelled && (
      String(order.orderStatus || "").toUpperCase() === "DELIVERED" ||
      order.isDelivered === true ||
      Boolean(order.deliveredAt)
    ));
    const purchasedItem = isDelivered ? order?.orderItems?.[Number(orderItemIndex)] : null;
    if (!purchasedItem || String(purchasedItem.productId) !== String(productId)) return sendResponse(res, 403, false, "You can review only a product from your delivered order");
    if (!Number.isInteger(Number(rating)) || Number(rating) < 1 || Number(rating) > 5 || !String(comment || "").trim()) return sendResponse(res, 400, false, "Provide a rating from 1 to 5 and a review comment");

    // Check if user already reviewed this product
    const existingReview = await Review.findOne({ product: productId, user: req.user.id });
    if (existingReview) {
      return sendResponse(res, 400, false, "You have already reviewed this product");
    }

    const review = await Review.create({
      product: productId,
      user: req.user.id,
      order: order._id,
      orderItemIndex: Number(orderItemIndex),
      rating,
      title,
      comment
    });

    // Pending reviews do not affect public product ratings until an admin approves them.
    const approved = await Review.aggregate([
      { $match: { product: product._id, moderationStatus: "APPROVED" } },
      { $group: { _id: null, average: { $avg: "$rating" }, count: { $sum: 1 } } },
    ]);
    product.ratingsAverage = approved[0]?.average || 0;
    product.ratingsCount = approved[0]?.count || 0;
    await product.save();

    return sendResponse(res, 201, true, "Review created successfully", review);
  } catch (error) {
    return sendResponse(res, 500, false, error.message);
  }
};

//Update review
// @route   PUT /api/reviews/:id
// @access  Private
export const updateReview = async (req, res) => {
  try {
    const { rating, title, comment } = req.body;

    if (rating !== undefined && (!Number.isInteger(Number(rating)) || Number(rating) < 1 || Number(rating) > 5)) {
      return sendResponse(res, 400, false, "Rating must be a whole number from 1 to 5");
    }
    if (title !== undefined && String(title).trim().length > 100) {
      return sendResponse(res, 400, false, "Review title must be 100 characters or less");
    }
    if (comment !== undefined && (!String(comment).trim() || String(comment).trim().length > 1000)) {
      return sendResponse(res, 400, false, "Review comment must contain 1 to 1000 characters");
    }

    const review = await Review.findById(req.params.id);
    if (!review) {
      return sendResponse(res, 404, false, "Review not found");
    }

    if (review.user.toString() !== req.user.id) {
      return sendResponse(res, 403, false, "Not authorized to update this review");
    }

    review.moderationStatus = "PENDING";
    if (rating !== undefined) review.rating = Number(rating);
    if (title !== undefined) review.title = String(title).trim();
    if (comment !== undefined) review.comment = String(comment).trim();

    const updatedReview = await review.save();

    const [approved] = await Review.aggregate([
      { $match: { product: review.product, moderationStatus: "APPROVED" } },
      { $group: { _id: null, average: { $avg: "$rating" }, count: { $sum: 1 } } },
    ]);
    await Product.findByIdAndUpdate(review.product, { ratingsAverage: approved?.average || 0, ratingsCount: approved?.count || 0 });

    return sendResponse(res, 200, true, "Review updated successfully", updatedReview);
  } catch (error) {
    return sendResponse(res, 500, false, error.message);
  }
};

//Delete review
// @route   DELETE /api/reviews/:id
// @access  Private
export const deleteReview = async (req, res) => {
  try {
    const review = await Review.findById(req.params.id);
    if (!review) {
      return sendResponse(res, 404, false, "Review not found");
    }

    if (review.user.toString() !== req.user.id && !["admin", "superadmin", "product_manager", "order_manager", "support_staff", "marketing_manager"].includes(req.user.role)) {
      return sendResponse(res, 403, false, "Not authorized to delete this review");
    }

    const productId = review.product;
    await review.deleteOne();

    // Update product ratings
    const reviews = await Review.find({ product: productId, moderationStatus: "APPROVED" });
    if (reviews.length > 0) {
      const ratingsAverage = reviews.reduce((acc, item) => acc + item.rating, 0) / reviews.length;
      const product = await Product.findById(productId);
      product.ratingsAverage = ratingsAverage;
      product.ratingsCount = reviews.length;
      await product.save();
    } else {
      const product = await Product.findById(productId);
      product.ratingsAverage = 0;
      product.ratingsCount = 0;
      await product.save();
    }

    return sendResponse(res, 200, true, "Review deleted successfully");
  } catch (error) {
    return sendResponse(res, 500, false, error.message);
  }
};


export const getMyReviews = async (req, res) => {
  try {
    const reviews = await Review.find({ user: req.user.id }).select("product order orderItemIndex rating title comment moderationStatus createdAt").sort({ createdAt: -1 });
    return sendResponse(res, 200, true, "Your reviews fetched successfully", reviews);
  } catch (error) { return sendResponse(res, 500, false, error.message); }
};
