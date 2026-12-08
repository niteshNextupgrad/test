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
    variants: [{
      color: String,
      size: String,
      material: String,
      sku: String
    }],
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