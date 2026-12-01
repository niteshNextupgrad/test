import Wishlist from "../models/wishlist.model.js";
import Product from "../models/product.model.js";
import { sendResponse } from "../controllers/auth.controller.js";

//Get user wishlist
export const getWishlist = async (req, res) => {
  try {
    const wishlist = await Wishlist.findOne({ user: req.user.id })
      .populate("items.productId", "name price images brand stock isAvailable");

    if (!wishlist) {
      return sendResponse(res, 200, true, "Wishlist is empty", {
        user: req.user.id,
        items: []
      });
    }

    return sendResponse(res, 200, true, "Wishlist fetched successfully", wishlist);
  } catch (error) {
    return sendResponse(res, 500, false, error.message);
  }
};

//Add item to wishlist
export const addToWishlist = async (req, res) => {
  try {
    const { productId } = req.body;

    const product = await Product.findById(productId);
    if (!product) {
      return sendResponse(res, 404, false, "Product not found");
    }

    let wishlist = await Wishlist.findOne({ user: req.user.id });

    if (!wishlist) {
      wishlist = await Wishlist.create({
        user: req.user.id,
        items: [{ productId }]
      });
    } else {
      const existingItem = wishlist.items.find(
        item => item.productId.toString() === productId
      );

      if (existingItem) {
        return sendResponse(res, 400, false, "Product already in wishlist");
      }

      wishlist.items.push({ productId });
      await wishlist.save();
    }

    return sendResponse(res, 200, true, "Item added to wishlist successfully", wishlist);
  } catch (error) {
    return sendResponse(res, 500, false, error.message);
  }
};

//Remove item from wishlist
export const removeFromWishlist = async (req, res) => {
  try {
    const { productId } = req.params;

    const wishlist = await Wishlist.findOne({ user: req.user.id });
    if (!wishlist) {
      return sendResponse(res, 404, false, "Wishlist not found");
    }

    wishlist.items = wishlist.items.filter(i => i.productId.toString() !== productId);
    await wishlist.save();

    return sendResponse(res, 200, true, "Item removed from wishlist successfully", wishlist);
  } catch (error) {
    return sendResponse(res, 500, false, error.message);
  }
};

//Check if product is in wishlist
export const checkWishlist = async (req, res) => {
  try {
    const { productId } = req.params;

    const wishlist = await Wishlist.findOne({ user: req.user.id });
    const isInWishlist = wishlist
      ? wishlist.items.some(i => i.productId.toString() === productId)
      : false;

    return sendResponse(res, 200, true, "Wishlist check completed", { isInWishlist });
  } catch (error) {
    return sendResponse(res, 500, false, error.message);
  }
};
