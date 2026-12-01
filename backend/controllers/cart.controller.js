import Cart from "../models/cart.model.js";
import Product from "../models/product.model.js";
import { sendResponse } from "../controllers/auth.controller.js";

//Get user cart
export const getCart = async (req, res) => {
  try {
    const cart = await Cart.findOne({ userId: req.user.id, status: "active" })
      .populate("items.productId", "name price images brand stock isAvailable");

    if (!cart) {
      return sendResponse(res, 200, true, "Cart is empty", {
        userId: req.user.id,
        items: [],
        totalAmount: 0
      });
    }

    // Calculate total amount
    let totalAmount = 0;
    cart.items.forEach(item => {
      totalAmount += item.productId.price * item.quantity;
    });

    return sendResponse(res, 200, true, "Cart fetched successfully", {
      _id: cart._id,
      userId: cart.userId,
      items: cart.items,
      totalAmount,
      status: cart.status
    });
  } catch (error) {
    return sendResponse(res, 500, false, error.message);
  }
};

//Add item to cart
export const addToCart = async (req, res) => {
  try {
    const { productId, quantity } = req.body;

    const product = await Product.findById(productId);
    if (!product) {
      return sendResponse(res, 404, false, "Product not found");
    }

    if (!product.isAvailable || product.stock < quantity) {
      return sendResponse(res, 400, false, "Product not available or insufficient stock");
    }

    let cart = await Cart.findOne({ userId: req.user.id, status: "active" });

    if (!cart) {
      cart = await Cart.create({
        userId: req.user.id,
        items: [{ productId, quantity }]
      });
    } else {
      const existingItem = cart.items.find(
        item => item.productId.toString() === productId
      );

      if (existingItem) {
        existingItem.quantity += quantity;
      } else {
        cart.items.push({ productId, quantity });
      }

      await cart.save();
    }

    return sendResponse(res, 200, true, "Item added to cart successfully", cart);
  } catch (error) {
    return sendResponse(res, 500, false, error.message);
  }
};

//Update cart item quantity
export const updateCartItem = async (req, res) => {
  try {
    const { productId } = req.params;
    const { quantity } = req.body;

    const product = await Product.findById(productId);
    if (!product) {
      return sendResponse(res, 404, false, "Product not found");
    }

    if (product.stock < quantity) {
      return sendResponse(res, 400, false, "Insufficient stock");
    }

    const cart = await Cart.findOne({ userId: req.user.id, status: "active" });
    if (!cart) {
      return sendResponse(res, 404, false, "Cart not found");
    }

    const item = cart.items.find(i => i.productId.toString() === productId);
    if (!item) {
      return sendResponse(res, 404, false, "Item not in cart");
    }

    item.quantity = quantity;
    await cart.save();

    return sendResponse(res, 200, true, "Cart item updated successfully", cart);
  } catch (error) {
    return sendResponse(res, 500, false, error.message);
  }
};

//Remove item from cart
export const removeFromCart = async (req, res) => {
  try {
    const { productId } = req.params;

    const cart = await Cart.findOne({ userId: req.user.id, status: "active" });
    if (!cart) {
      return sendResponse(res, 404, false, "Cart not found");
    }

    cart.items = cart.items.filter(i => i.productId.toString() !== productId);
    await cart.save();

    return sendResponse(res, 200, true, "Item removed from cart successfully", cart);
  } catch (error) {
    return sendResponse(res, 500, false, error.message);
  }
};

//Clear cart
export const clearCart = async (req, res) => {
  try {
    await Cart.findOneAndUpdate(
      { userId: req.user.id, status: "active" },
      { items: [] }
    );

    return sendResponse(res, 200, true, "Cart cleared successfully");
  } catch (error) {
    return sendResponse(res, 500, false, error.message);
  }
};
