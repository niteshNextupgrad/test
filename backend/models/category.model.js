import mongoose from "mongoose";

const categorySchema = new mongoose.Schema({
  name: { type: String, required: true, unique: true, trim: true },
  slug: { type: String, required: true, unique: true, lowercase: true },
  parent: { type: mongoose.Schema.Types.ObjectId, ref: "Category" },
  image: String,
  description: String,
  isActive: { type: Boolean, default: true }
}, { timestamps: true });

categorySchema.index({ name: "text", slug: 1 });

const Category = mongoose.model("Category", categorySchema);
export default Category;
