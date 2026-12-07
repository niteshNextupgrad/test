import express from "express";
import {
  register,
  login,
  googleLogin,
  refreshToken,
  getProfile,
  updateProfile,
  logout,
  forgotPassword,
  resetPassword
} from "../controllers/auth.controller.js";
import { protect } from "../middleware/auth.middleware.js";
import { authLimiter, passwordResetLimiter } from "../middleware/rateLimit.middleware.js";

const router = express.Router();

// Public routes (with rate limiting)
router.post("/register", authLimiter, register);
router.post("/login", authLimiter, login);
router.post("/google", authLimiter, googleLogin);
router.post("/refresh", refreshToken);
router.post("/forgot-password", passwordResetLimiter, forgotPassword);
router.post("/reset-password/:token", resetPassword);

// Protected routes
router.get("/profile", protect, getProfile);
router.put("/profile", protect, updateProfile);
router.post("/logout", protect, logout);

export default router;
