import mongoose from 'mongoose';
const returnRequestSchema = new mongoose.Schema({
  order: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', required: true, index: true },
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  items: [{ orderItemIndex: { type: Number, min: 0 }, productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true }, name: { type: String, required: true }, variant: { variantId: mongoose.Schema.Types.ObjectId, sku: String, color: String, size: String, material: String, unit: String, value: String }, quantity: { type: Number, required: true, min: 1 }, unitPrice: { type: Number, required: true } }],
  reason: { type: String, enum: ['Damaged', 'Defective', 'Wrong item', 'Not as described', 'Size or fit', 'Other'], required: true },
  description: { type: String, trim: true, maxlength: 2000, default: '' },
  images: [{ type: String }],
  status: { type: String, enum: ['REQUESTED', 'APPROVED', 'REJECTED', 'RECEIVED', 'REFUNDED'], default: 'REQUESTED', index: true },
  adminNote: { type: String, default: '' },
  decidedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  decidedAt: Date,
  receivedAt: Date,
}, { timestamps: true });
returnRequestSchema.index({ order: 1, user: 1, status: 1 });
export default mongoose.models.ReturnRequest || mongoose.model('ReturnRequest', returnRequestSchema);
