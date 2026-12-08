import mongoose from "mongoose";

const orderItemSchema = new mongoose.Schema({
  productId: { type: mongoose.Schema.Types.ObjectId, ref: "Product", required: true },
  name: { type: String, required: true },
  price: { type: Number, required: true },
  quantity: { type: Number, required: true, min: 1 },
  variant: { color: String, size: String, material: String },
  image: String
}, { _id: false });

const orderSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  cartId: { type: mongoose.Schema.Types.ObjectId, ref: "Cart" },
  campaignId: { type: mongoose.Schema.Types.ObjectId, ref: "Campaign", default: null },
  campaignConversionTracked: { type: Boolean, default: false },
  orderItems: [orderItemSchema],
  shippingAddress: {
    firstName: String,
    lastName: String,
    email: String,
    phone: String,
    address: { type: String, required: true },
    city: { type: String, required: true },
    state: { type: String, required: true },
    postalCode: { type: String, required: true },
    country: { type: String, required: true }
  },
  paymentMethod: { type: String, enum: ["COD", "ONLINE"], required: true },
  paymentResult: { id: String, status: String, update_time: String, email_address: String },
  itemsPrice: { type: Number, required: true },
  discountPrice: { type: Number, default: 0, min: 0 },
  couponCode: { type: String, default: "" },
  taxPrice: { type: Number, required: true },
  shippingPrice: { type: Number, required: true },
  totalPrice: { type: Number, required: true },
  orderStatus: { 
    type: String, 
    enum: ["PENDING", "CONFIRMED", "SHIPPED", "DELIVERED", "CANCELLED"], 
    default: "PENDING" 
  },
  isDelivered: { type: Boolean, default: false },
  isCancelled: { type: Boolean, default: false },
  cancelledAt: Date,
  deliveredAt: Date,
  isPaid: { type: Boolean, default: false },
  paidAt: Date
}, { timestamps: true });

const Order = mongoose.model("Order", orderSchema);
export default Order;