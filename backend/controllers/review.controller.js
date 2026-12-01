import Review from "../models/review.model.js";
import Product from "../models/product.model.js";
import { sendResponse } from "../controllers/auth.controller.js";

//Get reviews for a product
// @route   GET /api/reviews/product/:productId
// @access  Public
export const getProductReviews = async (req, res) => {
  try {
    const reviews = await Review.find({ product: req.params.productId })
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
    const { productId, rating, title, comment } = req.body;

    const product = await Product.findById(productId);
    if (!product) {
      return sendResponse(res, 404, false, "Product not found");
    }

    // Check if user already reviewed this product
    const existingReview = await Review.findOne({ product: productId, user: req.user.id });
    if (existingReview) {
      return sendResponse(res, 400, false, "You have already reviewed this product");
    }

    const review = await Review.create({
      product: productId,
      user: req.user.id,
      rating,
      title,
      comment
    });

    // Update product ratings
    const reviews = await Review.find({ product: productId });
    const ratingsAverage = reviews.reduce((acc, item) => acc + item.rating, 0) / reviews.length;
    product.ratingsAverage = ratingsAverage;
    product.ratingsCount = reviews.length;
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

    const review = await Review.findById(req.params.id);
    if (!review) {
      return sendResponse(res, 404, false, "Review not found");
    }

    if (review.user.toString() !== req.user.id) {
      return sendResponse(res, 403, false, "Not authorized to update this review");
    }

    review.rating = rating || review.rating;
    review.title = title || review.title;
    review.comment = comment || review.comment;

    const updatedReview = await review.save();

    // Update product ratings
    const reviews = await Review.find({ product: review.product });
    const ratingsAverage = reviews.reduce((acc, item) => acc + item.rating, 0) / reviews.length;
    const product = await Product.findById(review.product);
    product.ratingsAverage = ratingsAverage;
    product.ratingsCount = reviews.length;
    await product.save();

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

    if (review.user.toString() !== req.user.id && req.user.role !== "admin") {
      return sendResponse(res, 403, false, "Not authorized to delete this review");
    }

    const productId = review.product;
    await review.deleteOne();

    // Update product ratings
    const reviews = await Review.find({ product: productId });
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
