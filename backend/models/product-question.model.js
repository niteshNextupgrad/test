import mongoose from 'mongoose';

const productQuestionSchema = new mongoose.Schema({
  product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true, index: true },
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  question: { type: String, required: true, trim: true, maxlength: 1000 },
  answer: { type: String, trim: true, maxlength: 2000, default: '' },
  answeredBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  answeredAt: { type: Date, default: null },
  status: { type: String, enum: ['PENDING', 'APPROVED', 'REJECTED'], default: 'PENDING', index: true },
}, { timestamps: true });

productQuestionSchema.index({ product: 1, createdAt: -1 });
export default mongoose.model('ProductQuestion', productQuestionSchema);
