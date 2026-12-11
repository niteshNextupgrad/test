import User from "../models/user.model.js";
import Order from "../models/order.model.js"
import Wishlist from "../models/wishlist.model.js"
import Address from "../models/address.model.js"
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import crypto from "crypto";
import { sendPasswordResetEmail, sendWelcomeEmail } from "../utils/email.service.js";
import AuditLog from "../models/audit-log.model.js";

// Refresh sessions stay valid this many days and are renewed (sliding) on every refresh,
// so a customer who visits at least once in this window is never asked to sign in again.
const REFRESH_DAYS = Math.max(1, Number(process.env.REFRESH_TOKEN_DAYS) || 30);
// Old refresh token stays usable for this many seconds after rotation, so two tabs that
// refresh at the same moment do not log the user out.
const REFRESH_GRACE_SECONDS = 30;

// Cookie options. "lax" keeps the session when arriving from an email / WhatsApp / ad link.
const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax",
  maxAge: REFRESH_DAYS * 24 * 60 * 60 * 1000
};

// Generate access token (short lived - 15 min)
const generateAccessToken = (user) => {
  return jwt.sign(
    { id: user._id, role: user.role, type: "access" },
    process.env.JWT_ACCESS_SECRET,
    { expiresIn: process.env.JWT_ACCESS_EXPIRE || "15m" }
  );
};

// Generate refresh token (long lived - 7 days)
const generateRefreshToken = (user) => {
  return jwt.sign(
    { id: user._id, type: "refresh" },
    process.env.JWT_REFRESH_SECRET,
    { expiresIn: process.env.JWT_REFRESH_EXPIRE || `${REFRESH_DAYS}d` }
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
  await user.addRefreshToken(refreshToken, REFRESH_DAYS);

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
    const { name, email, password, mobile = "" } = req?.body || {};
    const normalizedName = String(name || "").trim();
    const normalizedEmail = String(email || "").trim().toLowerCase();
    const normalizedMobile = String(mobile || "").trim();
    if (normalizedName.length < 2 || normalizedName.length > 60 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail) || typeof password !== "string" || password.length < 6) {
      return sendResponse(res, 400, false, "Enter a valid name, email and password (at least 6 characters)");
    }
    if (normalizedMobile && !/^[0-9+\-() ]{7,20}$/.test(normalizedMobile)) {
      return sendResponse(res, 400, false, "Please provide a valid mobile number");
    }
    const userExists = await User.findOne({ email: normalizedEmail });
    if (userExists) {
      return sendResponse(res, 400, false, "User already exists");
    }

    const user = await User.create({
      name: normalizedName,
      email: normalizedEmail,
      password,
      mobile: normalizedMobile,
      role: "customer"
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
    const email = String(req.body.email || "").trim().toLowerCase();
    const password = req.body.password;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || typeof password !== "string" || !password) {
      return sendResponse(res, 400, false, "Enter a valid email and password");
    }

    const user = await User.findOne({ email }).select("+password");

    if (!user) {
      return sendResponse(res, 401, false, "Invalid email or password");
    }

    const isMatch = await comparePassword(password, user.password);

    if (!isMatch) {
      return sendResponse(res, 401, false, "Invalid email or password");
    }
    if (user.isBlocked && user.role === "customer") {
      return sendResponse(res, 403, false, "Your account has been blocked. Contact support.");
    }

    // Generate access and refresh tokens and set cookies
    await setTokenCookies(res, user);
    AuditLog.create({ actor: user._id, actorRole: user.role, actorEmail: user.email, actorName: user.name, action: "LOGIN", method: "POST", path: req.originalUrl, resource: "auth", statusCode: 200, ip: req.ip, userAgent: req.get("user-agent") || "", details: { event: "login" } }).catch(() => {});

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


// Google Identity Services sign-in. The backend verifies the ID token with Google's tokeninfo endpoint.
export const googleLogin = async (req, res) => {
  try {
    const credential = String(req.body.credential || '');
    if (!credential || !process.env.GOOGLE_CLIENT_ID) return sendResponse(res, 503, false, 'Google sign-in is not configured');
    const verifyResponse = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credential)}`);
    if (!verifyResponse.ok) return sendResponse(res, 401, false, 'Google credential is invalid or expired');
    const claims = await verifyResponse.json();
    if (claims.aud !== process.env.GOOGLE_CLIENT_ID || !['accounts.google.com', 'https://accounts.google.com'].includes(claims.iss) || !claims.sub || claims.email_verified !== 'true' || !claims.email) return sendResponse(res, 401, false, 'Google account could not be verified');
    const email = String(claims.email).toLowerCase();
    let user = await User.findOne({ $or: [{ googleId: claims.sub }, { email }] }).select('+password');
    if (user) {
      if (user.isBlocked && user.role === 'customer') return sendResponse(res, 403, false, 'Your account has been blocked. Contact support.');
      if (user.googleId && user.googleId !== claims.sub) return sendResponse(res, 409, false, 'This email is linked to another Google identity');
      user.googleId = claims.sub;
      user.authProviders = user.authProviders || [];
      if (!user.authProviders.includes('google')) user.authProviders.push('google');
      user.isVerified = true;
      if (!user.avatar && claims.picture) user.avatar = claims.picture;
      await user.save();
    } else {
      user = await User.create({ name: String(claims.name || email.split('@')[0]).slice(0, 60), email, password: crypto.randomBytes(32).toString('hex'), googleId: claims.sub, authProviders: ['google'], isVerified: true, avatar: claims.picture || '', role: 'customer' });
    }
    await setTokenCookies(res, user);
    return sendResponse(res, 200, true, 'Google sign-in successful', { _id: user._id, name: user.name, email: user.email, role: user.role, mobile: user.mobile || '', avatar: user.avatar || '' });
  } catch (error) { return sendResponse(res, 500, false, error.message); }
};

//   Refresh access token using refresh token cookie (with rotation)
export const refreshToken = async (req, res) => {
  try {
    const refreshToken = req.cookies.refreshToken;

    if (!refreshToken) {
      return sendResponse(res, 401, false, "No refresh token, authorization denied");
    }

    const decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);

    if (decoded.type !== "refresh") {
      return sendResponse(res, 401, false, "Invalid token type");
    }

    const user = await User.findById(decoded.id);
    if (!user) {
      return sendResponse(res, 401, false, "User not found");
    }
    if (user.isBlocked && user.role === "customer") {
      res.cookie("refreshToken", "", { ...cookieOptions, maxAge: 0 });
      res.cookie("accessToken", "", { ...cookieOptions, maxAge: 0 });
      return sendResponse(res, 403, false, "Your account has been blocked. Contact support.");
    }

    // Check if refresh token exists in user's stored tokens (rotation check)
    const storedToken = user.refreshTokens.find((t) => t.token === refreshToken);
    const tokenExists = Boolean(storedToken && new Date(storedToken.expiresAt) > new Date());
    if (!tokenExists) {
      // Token not found - possible theft, remove all tokens for security
      await user.removeAllRefreshTokens();
      res.cookie("refreshToken", "", { ...cookieOptions, maxAge: 0 });
      res.cookie("accessToken", "", { ...cookieOptions, maxAge: 0 });
      return sendResponse(res, 401, false, "Refresh token revoked. Please login again.");
    }

    // Rotate: remove old refresh token and add new one
    // The old token is kept for a few seconds (grace window) instead of being deleted at once.
    const graceEnd = new Date(Date.now() + REFRESH_GRACE_SECONDS * 1000);
    if (new Date(storedToken.expiresAt) > graceEnd) storedToken.expiresAt = graceEnd;
    const newRefreshToken = generateRefreshToken(user);
    await user.addRefreshToken(newRefreshToken, REFRESH_DAYS);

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

    const [user, totalOrders, wishlistItems, savedAddresses] = await Promise.all([
      User.findById(userId).select(
        "name email role mobile avatar isVerified createdAt"
      ),

      Order.countDocuments({ user: userId }),

      Wishlist.countDocuments({ user: userId }),
      Address.countDocuments({ user: userId }),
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
          savedAddresses,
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
    if (!user) return sendResponse(res, 404, false, "User not found");

    const name = typeof req.body.name === "string" ? req.body.name.trim() : user.name;
    const email = typeof req.body.email === "string" ? req.body.email.trim().toLowerCase() : user.email;
    const mobile = typeof req.body.mobile === "string" ? req.body.mobile.trim() : user.mobile;

    if (name.length < 2 || name.length > 60) {
      return sendResponse(res, 400, false, "Name must be between 2 and 60 characters");
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return sendResponse(res, 400, false, "Please provide a valid email address");
    }
    if (mobile && !/^[0-9+\-() ]{7,20}$/.test(mobile)) {
      return sendResponse(res, 400, false, "Please provide a valid mobile number");
    }

    const duplicate = await User.findOne({ email, _id: { $ne: user._id } });
    if (duplicate) return sendResponse(res, 409, false, "Email address is already in use");

    user.name = name;
    user.email = email;
    user.mobile = mobile;
    const updatedUser = await user.save();

    return sendResponse(res, 200, true, "Profile updated successfully", {
      _id: updatedUser._id,
      name: updatedUser.name,
      email: updatedUser.email,
      role: updatedUser.role,
      mobile: updatedUser.mobile || "",
      avatar: updatedUser.avatar || "",
      isVerified: updatedUser.isVerified,
      createdAt: updatedUser.createdAt,
    });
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

    AuditLog.create({ actor: req.user.id, actorRole: req.user.role, actorEmail: req.user.email || "", actorName: req.user.name || "", action: "LOGOUT", method: "POST", path: req.originalUrl, resource: "auth", statusCode: 200, ip: req.ip, userAgent: req.get("user-agent") || "", details: { event: "logout" } }).catch(() => {});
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
      process.env.JWT_RESET_SECRET,
      { expiresIn: "10m" }
    );

    // Save reset token to user
    user.resetPasswordToken = resetToken;
    user.resetPasswordExpire = Date.now() + 10 * 60 * 1000; // 10 minutes
    await user.save();

    // Send reset email via nodemailer
    const emailResult = await sendPasswordResetEmail(email, resetToken, user.name);
    if (!emailResult?.success) console.error("Password reset email delivery failed:", emailResult?.message || "Unknown email error");

    // Keep the same response for known and unknown emails to prevent account enumeration.
    return sendResponse(res, 200, true, "If the account exists, reset instructions have been sent");
  } catch (error) {
    return sendResponse(res, 500, false, error.message);
  }
};

// Reset password with token
export const resetPassword = async (req, res) => {
  try {
    const { token } = req.params;
    const { password } = req.body;

    if (!password || password.length < 8 || !/[A-Z]/.test(password) || !/[a-z]/.test(password) || !/[0-9]/.test(password)) {
      return sendResponse(res, 400, false, "Password must be at least 8 characters and include uppercase, lowercase and numeric characters");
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
