import mongoose from "mongoose";

const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true
    },
    description: {
      type: String,
      required: true
    },
    brand: {
      type: String,
      required: true,
      trim: true
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Category",
      required: true
    },
    images: [{
      type: String,
      required: true
    }],
    price: {
      type: Number,
      required: true,
      min: 0
    },
    discountedPrice: {
      type: Number,
      min: 0
    },
    stock: {
      type: Number,
      required: true,
      min: 0,
      default: 0
    },
    variantGroups: [{
      key: { type: String, required: true, trim: true },
      name: { type: String, trim: true, default: "Color" },
      value: { type: String, required: true, trim: true },
      colorCode: { type: String, trim: true, default: "" },
      images: [{ type: String, trim: true }],
    }],
    variants: [{
      groupKey: { type: String, trim: true, default: "" },
      label: { type: String, trim: true, default: "" },
      color: { type: String, trim: true, default: "" },
      colorCode: { type: String, trim: true, default: "" },
      size: { type: String, trim: true, default: "" },
      material: { type: String, trim: true, default: "" },
      unit: { type: String, trim: true, default: "" },
      value: { type: String, trim: true, default: "" },
      sku: { type: String, trim: true, default: "" },
      price: { type: Number, min: 0 },
      discountedPrice: { type: Number, min: 0 },
      stock: { type: Number, min: 0, default: 0 },
      images: [{ type: String, trim: true }]
    }],
    // Category-dependent details (e.g. RAM/storage, fabric/fit, dimensions/material).
    attributes: { type: mongoose.Schema.Types.Mixed, default: {} },
    specifications: [{
      key: {
        type: String,
        required: true
      },
      value: {
        type: String,
        required: true
      }
    }],
    ratingsAverage: {
      type: Number,
      min: 0,
      max: 5,
      default: 0
    },
    ratingsCount: {
      type: Number,
      default: 0
    },
    seller: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },
    isActive: {
      type: Boolean,
      default: true
    },
    isAvailable: {
      type: Boolean,
      default: true
    },
    tags: [{
      type: String
    }],
    isFeatured: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

productSchema.index({ name: "text", description: "text", brand: "text", tags: "text" });
productSchema.index({ category: 1, price: 1 });
productSchema.index({ stock: 1, isActive: 1 });

const Product = mongoose.model("Product", productSchema);
export default Product;