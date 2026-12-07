import Review from "../../models/review.model.js";
import Product from "../../models/product.model.js";

const send = (res, status, success, message, data = null) => res.status(status).json({ success, message, data });
const refreshProductRating = async (productId) => {
  const [result] = await Review.aggregate([{ $match: { product: productId, moderationStatus: "APPROVED" } }, { $group: { _id: null, average: { $avg: "$rating" }, count: { $sum: 1 } } }]);
  await Product.findByIdAndUpdate(productId, { ratingsAverage: result?.average || 0, ratingsCount: result?.count || 0 });
};
export const getAdminReviews = async (_req, res) => {
  try { const reviews = await Review.find({}).populate("user", "name email").populate("product", "name images").sort({ createdAt: -1 }); return res.json({ success: true, data: reviews }); }
  catch (error) { return send(res, 500, false, error.message); }
};
export const updateAdminReviewStatus = async (req, res) => {
  try {
    const { status } = req.body;
    if (!["PENDING", "APPROVED", "REJECTED"].includes(status)) return send(res, 400, false, "Invalid review status");
    const review = await Review.findById(req.params.id);
    if (!review) return send(res, 404, false, "Review not found");
    review.moderationStatus = status; await review.save(); await refreshProductRating(review.product);
    return send(res, 200, true, "Review status updated", review);
  } catch (error) { return send(res, 500, false, error.message); }
};
