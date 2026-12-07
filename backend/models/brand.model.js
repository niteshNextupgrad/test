import mongoose from "mongoose";

const brandSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, unique: true, maxlength: 60 },
  slug: { type: String, required: true, trim: true, lowercase: true, unique: true },
  description: { type: String, trim: true, maxlength: 500, default: "" },
  logo: { type: String, trim: true, default: "" },
  isActive: { type: Boolean, default: true },
}, { timestamps: true });

export default mongoose.models.Brand || mongoose.model("Brand", brandSchema);
