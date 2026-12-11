import mongoose from 'mongoose';

const priceAlertSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
  targetPrice: { type: Number, required: true, min: 1 },
  lastNotifiedPrice: { type: Number, default: null },
  isActive: { type: Boolean, default: true },
  notifiedAt: { type: Date, default: null },
}, { timestamps: true });
priceAlertSchema.index({ user: 1, product: 1 }, { unique: true });
priceAlertSchema.index({ product: 1, isActive: 1, targetPrice: 1 });
export default mongoose.model('PriceAlert', priceAlertSchema);
