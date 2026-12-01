import express from "express";
import {
  getWishlist,
  addToWishlist,
  removeFromWishlist,
  checkWishlist
} from "../controllers/wishlist.controller.js";
import { protect } from "../middleware/auth.middleware.js";

const router = express.Router();

// Private
router.get("/", protect, getWishlist);
router.post("/", protect, addToWishlist);
router.get("/check/:productId", protect, checkWishlist);
router.delete("/:productId", protect, removeFromWishlist);

export default router;
