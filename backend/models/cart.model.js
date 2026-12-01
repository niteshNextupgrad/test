import mongoose from "mongoose";

const cartItemSchema = new mongoose.Schema({
  productId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Product",
    required: true
  },
  quantity: {
    type: Number,
    required: true,
    min: 1,
    default: 1
  }
}, { _id: false });

const cartSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true
  },
  items: [cartItemSchema],
  totalAmount: {
    type: Number,
    default: 0
  },
  couponApplied: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Coupon"
  },
  status: {
    type: String,
    enum: ["active", "checkedout", "completed", "cancelled"],
    default: "active"
  }
}, { timestamps: true });

cartSchema.index({ userId: 1, "items.productId": 1 }, { unique: true });

const Cart = mongoose.model("Cart", cartSchema);
export default Cart;