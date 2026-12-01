import mongoose from "mongoose";

const paymentSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },
    orderId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Order",
        required: true
    },
    amount: {
        type: Number,
        required: true,
        min: 0
    },
    currency: {
        type: String,
        enum: ["INR", "USD", "EUR", "GBP", "AED", "SAR"],
        default: "INR"
    },
    paymentMethod: {
        type: String,
        enum: ["COD", "ONLINE"],
        required: true
    },
    paymentGateway: {
        type: String,
        enum: ["RAZORPAY", "PAYPAL", "STRIPE"],
        default: "RAZORPAY"
    },
    gatewayOrderId: {
        type: String,
        default: ''
    },
    gatewayPaymentId: {
        type: String,
        default: ''
    },
    status: {
        type: String,
        enum: ["PENDING", "SUCCESS", "FAILED", "REFUNDED"],
        default: "PENDING"
    },
    billingAddress: {
        address: String,
        city: String,
        state: String,
        postalCode: String,
        country: String
    },
    shippingAddress: {
        address: String,
        city: String,
        state: String,
        postalCode: String,
        country: String
    },
    notes: {
        type: String,
        default: ''
    }

}, { timestamps: true })

const Payment = mongoose.model("Payment", paymentSchema);
export default Payment;