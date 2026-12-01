import User from "../models/user.model.js";
import Order from "../models/order.model.js"
import Wishlist from "../models/wishlist.model.js"
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import { sendPasswordResetEmail, sendWelcomeEmail } from "../utils/email.service.js";

// Cookie options
const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "strict",
  maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
};

// Generate access token (short lived - 15 min)
const generateAccessToken = (user) => {
  return jwt.sign(
    { id: user._id, role: user.role, type: "access" },
    process.env.JWT_ACCESS_SECRET || "access_secret",
    { expiresIn: process.env.JWT_ACCESS_EXPIRE || "15m" }
  );
};

// Generate refresh token (long lived - 7 days)
const generateRefreshToken = (user) => {
  return jwt.sign(
    { id: user._id, type: "refresh" },
    process.env.JWT_REFRESH_SECRET || "refresh_secret",
    { expiresIn: process.env.JWT_REFRESH_EXPIRE || "7d" }
  );
};

// Compare plain password with hashed password
const comparePassword = async (plainPassword, hashedPassword) => {
  return await bcrypt.compare(plainPassword, hashedPassword);
};

// Helper: standard response
export const sendResponse = (res, statusCode, success, message, data = null) => {
  return res.status(statusCode).json({
    success,
    message,
    data
  });
};

// set access & refresh tokens in cookies (and store refresh token in DB)
const setTokenCookies = async (res, user) => {
  const accessToken = generateAccessToken(user);
  const refreshToken = generateRefreshToken(user);

  // Store refresh token in database for rotation tracking
  await user.addRefreshToken(refreshToken, 7);

  res.cookie("accessToken", accessToken, {
    ...cookieOptions,
    maxAge: 15 * 60 * 1000 // 15 minutes
  });

  res.cookie("refreshToken", refreshToken, cookieOptions);

  return { accessToken, refreshToken };
};

// Register a new user
export const register = async (req, res) => {
  try {
    const { name, email, password, mobile = "", role = "customer" } = req?.body || {};
    if (!name || !email || !password) {
      return sendResponse(res, 500, false, "Name, Email and password fields are required!");
    }
    const userExists = await User.findOne({ email });
    if (userExists) {
      return sendResponse(res, 400, false, "User already exists");
    }

    const user = await User.create({
      name,
      email,
      password,
      mobile,
      role: role || "customer"
    });

    await setTokenCookies(res, user);

    // Send welcome email
    // await sendWelcomeEmail(email, name);

    return sendResponse(res, 201, true, "User registered successfully", {
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role
    });
  } catch (error) {
    console.log(error.message)
    return sendResponse(res, 500, false, error.message);
  }
};

// Authenticate user & set tokens in cookies
export const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email }).select("+password");

    if (!user) {
      return sendResponse(res, 401, false, "Invalid email or password");
    }

    const isMatch = await comparePassword(password, user.password);

    if (!isMatch) {
      return sendResponse(res, 401, false, "Invalid email or password");
    }

    // Generate access and refresh tokens and set cookies
    await setTokenCookies(res, user);

    // Return only required user information
    const userData = {
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      mobile: user.mobile || "",
      avatar: user.avatar || "",
    };

    return sendResponse(
      res,
      200,
      true,
      "Login successful",
      userData
    );

  } catch (error) {
    return sendResponse(res, 500, false, error.message);
  }
};


//   Refresh access token using refresh token cookie (with rotation)
export const refreshToken = async (req, res) => {
  try {
    const refreshToken = req.cookies.refreshToken;

    if (!refreshToken) {
      return sendResponse(res, 401, false, "No refresh token, authorization denied");
    }

    const decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET || "refresh_secret");

    if (decoded.type !== "refresh") {
      return sendResponse(res, 401, false, "Invalid token type");
    }

    const user = await User.findById(decoded.id);
    if (!user) {
      return sendResponse(res, 401, false, "User not found");
    }

    // Check if refresh token exists in user's stored tokens (rotation check)
    const tokenExists = user.refreshTokens.some((t) => t.token === refreshToken);
    if (!tokenExists) {
      // Token not found - possible theft, remove all tokens for security
      await user.removeAllRefreshTokens();
      res.cookie("refreshToken", "", { ...cookieOptions, maxAge: 0 });
      res.cookie("accessToken", "", { ...cookieOptions, maxAge: 0 });
      return sendResponse(res, 401, false, "Refresh token revoked. Please login again.");
    }

    // Rotate: remove old refresh token and add new one
    await user.removeRefreshToken(refreshToken);
    const newRefreshToken = generateRefreshToken(user);
    await user.addRefreshToken(newRefreshToken, 7);

    // Set new access token cookie
    const accessToken = generateAccessToken(user);
    res.cookie("accessToken", accessToken, {
      ...cookieOptions,
      maxAge: 15 * 60 * 1000 // 15 minutes
    });

    // Set new refresh token cookie
    res.cookie("refreshToken", newRefreshToken, cookieOptions);

    return sendResponse(res, 200, true, "Access token refreshed", {
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role
    });
  } catch (error) {
    return sendResponse(res, 401, false, "Token expired or invalid");
  }
};

//   Get logged in user profile (verify from cookie)
export const getProfile = async (req, res) => {
  try {
    const userId = req.user.id;

    const [user, totalOrders, wishlistItems] = await Promise.all([
      User.findById(userId).select(
        "name email role mobile avatar isVerified createdAt"
      ),

      Order.countDocuments({ user: userId }),

      Wishlist.countDocuments({ user: userId }),
    ]);

    if (!user) {
      return sendResponse(res, 404, false, "User not found");
    }

    return sendResponse(
      res,
      200,
      true,
      "Profile fetched successfully",
      {
        user,
        stats: {
          totalOrders,
          wishlistItems,
          rewardPoints: 0,
        },
      }
    );
  } catch (error) {
    return sendResponse(res, 500, false, error.message);
  }
};

//   Update user profile
export const updateProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);

    if (user) {
      user.name = req.body.name || user.name;
      user.email = req.body.email || user.email;
      if (req.body.password) {
        user.password = req.body.password;
      }

      const updatedUser = await user.save();
      return sendResponse(res, 200, true, "Profile updated successfully", {
        _id: updatedUser._id,
        name: updatedUser.name,
        email: updatedUser.email,
        role: updatedUser.role
      });
    } else {
      return sendResponse(res, 404, false, "User not found");
    }
  } catch (error) {
    return sendResponse(res, 500, false, error.message);
  }
};

// Logout user - clear cookies & remove refresh token
export const logout = async (req, res) => {
  try {
    const refreshToken = req.cookies.refreshToken;

    if (refreshToken) {
      const user = await User.findById(req.user.id);
      if (user) {
        await user.removeRefreshToken(refreshToken);
      }
    }

    res.cookie("accessToken", "", {
      ...cookieOptions,
      maxAge: 0
    });
    res.cookie("refreshToken", "", {
      ...cookieOptions,
      maxAge: 0
    });

    return sendResponse(res, 200, true, "Logged out successfully");
  } catch (error) {
    return sendResponse(res, 500, false, error.message);
  }
};

// Forgot password - generate reset token (send via email, NOT in response)
export const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;

    const user = await User.findOne({ email });
    if (!user) {
      // Don't reveal if email exists or not (security)
      return sendResponse(res, 200, true, "If email exists, reset link has been sent");
    }

    // Generate reset token
    const resetToken = jwt.sign(
      { id: user._id, type: "password_reset" },
      process.env.JWT_RESET_SECRET || "reset_secret",
      { expiresIn: "10m" }
    );

    // Save reset token to user
    user.resetPasswordToken = resetToken;
    user.resetPasswordExpire = Date.now() + 10 * 60 * 1000; // 10 minutes
    await user.save();

    // Send reset email via nodemailer
    await sendPasswordResetEmail(email, resetToken, user.name);

    return sendResponse(res, 200, true, "Password reset instructions sent to your email");
  } catch (error) {
    return sendResponse(res, 500, false, error.message);
  }
};

// Reset password with token
export const resetPassword = async (req, res) => {
  try {
    const { token } = req.params;
    const { password } = req.body;

    if (!password || password.length < 6) {
      return sendResponse(res, 400, false, "Password must be at least 6 characters");
    }

    const user = await User.findOne({
      resetPasswordToken: token,
      resetPasswordExpire: { $gt: Date.now() }
    });

    if (!user) {
      return sendResponse(res, 400, false, "Invalid or expired reset token");
    }

    // Set new password (pre-save hook will hash it)
    user.password = password;
    user.resetPasswordToken = undefined;
    user.resetPasswordExpire = undefined;
    await user.save();

    // Remove all refresh tokens (force re-login on all devices)
    await user.removeAllRefreshTokens();
    res.cookie("refreshToken", "", { ...cookieOptions, maxAge: 0 });
    res.cookie("accessToken", "", { ...cookieOptions, maxAge: 0 });

    return sendResponse(res, 200, true, "Password reset successfully");
  } catch (error) {
    return sendResponse(res, 500, false, error.message);
  }
};
