import mongoose from "mongoose";
import Product from "../models/product.model.js";
import Category from "../models/category.model.js";
import Cart from "../models/cart.model.js";
import Wishlist from "../models/wishlist.model.js";
import { sendResponse } from "./auth.controller.js";

const ADMIN_ROLES = ["admin", "superadmin", "product_manager", "order_manager", "support_staff", "marketing_manager"];
const escapeRegex = (value = "") => String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const baseDiscountIsValid = {
  $and: [
    { $gt: [{ $ifNull: ["$discountedPrice", 0] }, 0] },
    { $lt: ["$discountedPrice", "$price"] },
  ],
};

const productEffectivePriceExpression = () => ({
  $let: {
    vars: { options: { $ifNull: ["$variants", []] } },
    in: {
      $cond: [
        { $gt: [{ $size: "$$options" }, 0] },
        {
          $min: {
            $map: {
              input: "$$options",
              as: "variant",
              in: {
                $let: {
                  vars: { regular: { $cond: [{ $gt: [{ $ifNull: ["$$variant.price", 0] }, 0] }, "$$variant.price", "$price"] } },
                  in: {
                    $cond: [
                      {
                        $and: [
                          { $gt: [{ $ifNull: ["$$variant.discountedPrice", 0] }, 0] },
                          { $lt: ["$$variant.discountedPrice", "$$regular"] },
                        ],
                      },
                      "$$variant.discountedPrice",
                      {
                        $cond: [
                          {
                            $and: [
                              {
                                $or: [
                                  { $lte: [{ $ifNull: ["$$variant.price", 0] }, 0] },
                                  { $eq: ["$$variant.price", "$price"] },
                                ],
                              },
                              baseDiscountIsValid,
                            ],
                          },
                          "$discountedPrice",
                          "$$regular",
                        ],
                      },
                    ],
                  },
                },
              },
            },
          },
        },
        { $cond: [baseDiscountIsValid, "$discountedPrice", "$price"] },
      ],
    },
  },
});

const hasOptionSaleExpression = {
  $gt: [
    {
      $size: {
        $filter: {
          input: { $ifNull: ["$variants", []] },
          as: "variant",
          cond: {
            $and: [
              { $gt: [{ $ifNull: ["$$variant.discountedPrice", 0] }, 0] },
              { $lt: ["$$variant.discountedPrice", { $ifNull: ["$$variant.price", "$price"] }] },
            ],
          },
        },
      },
    },
    0,
  ],
};


// Public product listing with server-side search, filters, sorting and pagination.
export const getProducts = async (req, res) => {
  try {
    const {
      page = 1,
      limit = 12,
      category = "",
      brand = "",
      size = "",
      color = "",
      inStock = "",
      minPrice = "",
      maxPrice = "",
      search = "",
      rating = "",
      onSale = "",
      sort = "featured",
    } = req.query;

    const safePage = Math.max(1, Number.parseInt(page, 10) || 1);
    const safeLimit = Math.min(48, Math.max(1, Number.parseInt(limit, 10) || 12));

    const query = {
      isActive: true,
      isAvailable: true,
    };

    // CATEGORY FILTER
    if (category) {
      if (mongoose.isValidObjectId(category)) {
        query.category = new mongoose.Types.ObjectId(category);
      } else {
        const categoryDoc = await Category.findOne({
          slug: String(category).toLowerCase(),
          isActive: true,
        }).select("_id");

        query.category = categoryDoc?._id || null;
      }
    }

    // BRAND FILTER
    if (brand.trim()) {
      query.brand = {
        $regex: escapeRegex(brand.trim()),
        $options: "i",
      };
    }

    // VARIANT AND AVAILABILITY FILTERS
    if (String(size).trim()) query.variants = { ...(query.variants || {}), $elemMatch: { size: { $regex: escapeRegex(String(size).trim()), $options: "i" }, stock: { $gt: 0 } } };
    if (String(color).trim()) query.variants = { ...(query.variants || {}), $elemMatch: { ...(query.variants?.$elemMatch || {}), color: { $regex: escapeRegex(String(color).trim()), $options: "i" }, stock: { $gt: 0 } } };
    if (String(inStock) === "true") query.$and = [...(query.$and || []), { $or: [{ variants: { $elemMatch: { stock: { $gt: 0 } } } }, { variants: { $size: 0 }, stock: { $gt: 0 } }] }];

    // SEARCH FILTER
    const searchTerm = String(search).trim();

    if (searchTerm) {
      const expression = {
        $regex: escapeRegex(searchTerm),
        $options: "i",
      };

      query.$or = [
        { name: expression },
        { brand: expression },
        { description: expression },
        { tags: expression },
      ];
    }

    // PRICE FILTER
    const min = minPrice === "" ? null : Number(minPrice);
    const max = maxPrice === "" ? null : Number(maxPrice);

    if (
      (min !== null && Number.isFinite(min)) ||
      (max !== null && Number.isFinite(max))
    ) {
      const effectivePrice = productEffectivePriceExpression();

      const conditions = [];

      if (min !== null && Number.isFinite(min)) {
        conditions.push({ $gte: [effectivePrice, min] });
      }

      if (max !== null && Number.isFinite(max)) {
        conditions.push({ $lte: [effectivePrice, max] });
      }

      query.$expr =
        conditions.length === 1
          ? conditions[0]
          : { $and: conditions };
    }

    // RATING FILTER
    const minRating = Number(rating);

    if (rating !== "" && Number.isFinite(minRating)) {
      query.ratingsAverage = { $gte: minRating };
    }

    // ON SALE FILTER
    if (String(onSale) === "true") {
      const saleCondition = {
        $or: [
          {
            $and: [
              baseDiscountIsValid,
              {
                $or: [
                  { $eq: [{ $size: { $ifNull: ["$variants", []] } }, 0] },
                  {
                    $gt: [
                      {
                        $size: {
                          $filter: {
                            input: { $ifNull: ["$variants", []] },
                            as: "variant",
                            cond: {
                              $or: [
                                { $eq: [{ $ifNull: ["$$variant.price", null] }, null] },
                                { $eq: ["$$variant.price", "$price"] },
                              ],
                            },
                          },
                        },
                      },
                      0,
                    ],
                  },
                ],
              },
            ],
          },
          hasOptionSaleExpression,
        ],
      };

      query.$expr = query.$expr
        ? { $and: [query.$expr, saleCondition] }
        : saleCondition;
    }

    // SORT OPTIONS
    const sortOptions = {
      featured: {
        ratingsAverage: -1,
        ratingsCount: -1,
        createdAt: -1,
      },
      newest: {
        createdAt: -1,
      },
      rating: {
        ratingsAverage: -1,
        ratingsCount: -1,
        createdAt: -1,
      },
      discount_desc: {
        discountPercentage: -1,
        createdAt: -1,
      },
      discount_asc: {
        discountPercentage: 1,
        createdAt: -1,
      },
    };

    const sortBy = sortOptions[sort] || sortOptions.featured;

    const sortStage =
      sort === "price_asc"
        ? { effectivePrice: 1, createdAt: -1 }
        : sort === "price_desc"
          ? { effectivePrice: -1, createdAt: -1 }
          : sortBy;

    // FETCH FILTERED PRODUCTS AND TOTAL COUNT
    const [products, total] = await Promise.all([
      Product.aggregate([
        // IMPORTANT: APPLY FILTERS BEFORE SORTING AND PAGINATION
        { $match: query },

        {
          $addFields: {
            effectivePrice: productEffectivePriceExpression(),

            discountPercentage: {
              $cond: [
                {
                  $and: [
                    { $ne: ["$discountedPrice", null] },
                    { $lt: ["$discountedPrice", "$price"] },
                    { $gt: ["$price", 0] },
                  ],
                },
                {
                  $multiply: [
                    {
                      $divide: [
                        {
                          $subtract: [
                            "$price",
                            "$discountedPrice",
                          ],
                        },
                        "$price",
                      ],
                    },
                    100,
                  ],
                },
                0,
              ],
            },
          },
        },

        { $sort: sortStage },
        { $skip: (safePage - 1) * safeLimit },
        { $limit: safeLimit },

        {
          $lookup: {
            from: Category.collection.name,
            localField: "category",
            foreignField: "_id",
            as: "category",
          },
        },

        {
          $unwind: {
            path: "$category",
            preserveNullAndEmptyArrays: true,
          },
        },

        {
          $project: {
            name: 1,
            slug: 1,
            description: 1,
            brand: 1,
            category: {
              _id: "$category._id",
              name: "$category.name",
              slug: "$category.slug",
            },
            images: 1,
            price: 1,
            discountedPrice: 1,
            stock: 1,
            variants: 1,
            ratingsAverage: 1,
            ratingsCount: 1,
            tags: 1,
            isAvailable: 1,
            createdAt: 1,
          },
        },
      ]),

      Product.countDocuments(query),
    ]);

    return sendResponse(
      res,
      200,
      true,
      "Products fetched successfully",
      {
        products,
        total,
        currentPage: safePage,
        totalPages: Math.ceil(total / safeLimit),
        pageSize: safeLimit,
      }
    );
  } catch (error) {
    return sendResponse(res, 500, false, error.message);
  }
};

// Get one active public product.
export const getProduct = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return sendResponse(res, 404, false, "Product not found");
    const product = await Product.findOne({ _id: req.params.id, isActive: true, isAvailable: true })
      .populate("category", "name slug")
      .populate("seller", "name")
      .lean();
    if (!product) return sendResponse(res, 404, false, "Product not found");
    return sendResponse(res, 200, true, "Product fetched successfully", product);
  } catch (error) {
    return sendResponse(res, 500, false, error.message);
  }
};

// Seller/Admin product operations
export const createProduct = async (req, res) => {
  try {
    const { name, slug, description, brand, category, images, price, discountedPrice, stock, variants, specifications, attributes, tags, isAvailable } = req.body;
    const productExists = await Product.findOne({ slug });
    if (productExists) return sendResponse(res, 400, false, "Product slug already exists");
    const categoryExists = await Category.findById(category);
    if (!categoryExists) return sendResponse(res, 400, false, "Invalid category");
    const normalizedVariants = (variants || []).map((variant) => ({
      ...variant,
      price: variant.price === '' || variant.price == null ? Number(price) : Number(variant.price),
      discountedPrice: variant.discountedPrice === '' || variant.discountedPrice == null ? undefined : Number(variant.discountedPrice),
      stock: Number(variant.stock || 0),
    }));
    const totalStock = normalizedVariants.length ? normalizedVariants.reduce((sum, variant) => sum + Number(variant.stock || 0), 0) : Number(stock || 0);
    const product = await Product.create({ name, slug, description, brand, category, images: images || [], price, discountedPrice, stock: totalStock, variants: normalizedVariants, attributes: attributes || {}, specifications: specifications || [], seller: req.user.id, isAvailable: isAvailable !== undefined ? isAvailable : true, tags: tags || [] });
    return sendResponse(res, 201, true, "Product created successfully", product);
  } catch (error) { return sendResponse(res, 500, false, error.message); }
};

export const updateProduct = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) return sendResponse(res, 404, false, "Product not found");
    if (product.seller.toString() !== req.user.id && !ADMIN_ROLES.includes(req.user.role)) return sendResponse(res, 403, false, "Not authorized to update this product");
    const { seller, ...updateData } = req.body;
    if (updateData.category && !await Category.findById(updateData.category)) return sendResponse(res, 400, false, "Invalid category");
    if (Array.isArray(updateData.variants)) {
      updateData.variants = updateData.variants.map((variant) => ({
        ...variant,
        price: variant.price === '' || variant.price == null ? Number(updateData.price ?? product.price) : Number(variant.price),
        discountedPrice: variant.discountedPrice === '' || variant.discountedPrice == null ? undefined : Number(variant.discountedPrice),
        stock: Number(variant.stock || 0),
      }));
      updateData.stock = updateData.variants.reduce((sum, variant) => sum + Number(variant.stock || 0), 0);
    }
    const updatedProduct = await Product.findByIdAndUpdate(req.params.id, updateData, { new: true, runValidators: true }).populate("category", "name slug").populate("seller", "name email role");
    return sendResponse(res, 200, true, "Product updated successfully", updatedProduct);
  } catch (error) { return sendResponse(res, 500, false, error.message); }
};

export const deleteProduct = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) return sendResponse(res, 404, false, "Product not found");
    if (product.seller.toString() !== req.user.id && !ADMIN_ROLES.includes(req.user.role)) return sendResponse(res, 403, false, "Not authorized to delete this product");
    await product.deleteOne();
    return sendResponse(res, 200, true, "Product deleted successfully");
  } catch (error) { return sendResponse(res, 500, false, error.message); }
};

export const getSellerProducts = async (req, res) => {
  try {
    const products = await Product.find({ seller: req.user.id, isActive: true }).populate("category", "name slug").sort({ createdAt: -1 });
    return sendResponse(res, 200, true, "Seller products fetched successfully", products);
  } catch (error) { return sendResponse(res, 500, false, error.message); }
};
