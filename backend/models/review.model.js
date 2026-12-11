import mongoose from "mongoose";

const reviewSchema = new mongoose.Schema({
  product: { type: mongoose.Schema.Types.ObjectId, ref: "Product", required: true },
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  order: { type: mongoose.Schema.Types.ObjectId, ref: "Order", default: null },
  orderItemIndex: { type: Number, min: 0, default: null },
  rating: { type: Number, min: 1, max: 5, required: true },
  title: String,
  comment: { type: String, required: true },
  isReviewed: { type: Boolean, default: true },
  moderationStatus: { type: String, enum: ["PENDING", "APPROVED", "REJECTED"], default: "PENDING" },
  sellerReply: { type: String, trim: true, maxlength: 1000, default: "" },
  sellerReplyAt: { type: Date, default: null },
  sellerReport: { type: String, trim: true, maxlength: 1000, default: "" },
  sellerReportedAt: { type: Date, default: null }
}, { timestamps: true });

reviewSchema.index({ product: 1, user: 1 }, { unique: true });

const Review = mongoose.model("Review", reviewSchema);
export default Review;
