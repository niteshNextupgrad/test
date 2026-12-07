import mongoose from 'mongoose';
const newsletterSchema = new mongoose.Schema({
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  status: { type: String, enum: ['subscribed', 'unsubscribed'], default: 'subscribed', index: true },
  source: { type: String, default: 'website' },
  unsubscribeToken: { type: String, unique: true, sparse: true },
  subscribedAt: { type: Date, default: Date.now },
  unsubscribedAt: Date,
}, { timestamps: true });
export default mongoose.models.NewsletterSubscriber || mongoose.model('NewsletterSubscriber', newsletterSchema);
