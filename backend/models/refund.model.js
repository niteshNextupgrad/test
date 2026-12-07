import mongoose from 'mongoose';
const refundSchema = new mongoose.Schema({
  order: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', required: true, index: true },
  payment: { type: mongoose.Schema.Types.ObjectId, ref: 'Payment' },
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  returnRequest: { type: mongoose.Schema.Types.ObjectId, ref: 'ReturnRequest' },
  idempotencyKey: { type: String, unique: true, sparse: true },
  amount: { type: Number, required: true, min: 0.01 },
  reason: { type: String, required: true, trim: true, maxlength: 1000 },
  status: { type: String, enum: ['REQUESTED', 'APPROVED', 'PROCESSING', 'PROCESSED', 'REJECTED', 'FAILED'], default: 'REQUESTED', index: true },
  method: { type: String, enum: ['RAZORPAY', 'MANUAL'], default: 'MANUAL' },
  gatewayRefundId: String,
  reference: String,
  adminNote: String,
  processedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  processedAt: Date,
}, { timestamps: true });
refundSchema.index({ returnRequest: 1 }, { unique: true, sparse: true });
export default mongoose.models.Refund || mongoose.model('Refund', refundSchema);
