import mongoose from 'mongoose';
const storeSettingSchema = new mongoose.Schema({
  key: { type: String, required: true, unique: true, trim: true },
  value: { type: mongoose.Schema.Types.Mixed, required: true },
  label: { type: String, required: true },
  group: { type: String, default: 'general' },
  updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: true });
export default mongoose.models.StoreSetting || mongoose.model('StoreSetting', storeSettingSchema);
