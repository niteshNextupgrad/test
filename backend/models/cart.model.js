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
  },
  variant: {
    variantId: mongoose.Schema.Types.ObjectId,
    groupKey: String,
    label: String,
    color: String,
    colorCode: String,
    size: String,
    material: String,
    unit: String,
    value: String,
    sku: String,
    price: Number,
    discountedPrice: Number,
    stock: Number,
    images: [String]
  }
});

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

cartSchema.index({ userId: 1 }, { unique: true, partialFilterExpression: { status: "active" }, name: "one_active_cart_per_user" });

const Cart = mongoose.model("Cart", cartSchema);
export default Cart;