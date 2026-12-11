import jwt from "jsonwebtoken";
import User from "../models/user.model.js";
import RolePermission from "../models/role-permission.model.js";

const sendResponse = (res, statusCode, success, message) =>
  res.status(statusCode).json({ success, message });

const ADMIN_ROLES = [
  "admin",
  "superadmin",
  "product_manager",
  "order_manager",
  "support_staff",
  "marketing_manager",
];

export const protect = async (req, res, next) => {
  const token = req.cookies?.accessToken;
  if (!token) return sendResponse(res, 401, false, "Not authorized, no token");

  try {
    const decoded = jwt.verify(
      token,
      process.env.JWT_ACCESS_SECRET
    );
    if (decoded.type !== "access" || !decoded.id) {
      return sendResponse(res, 401, false, "Invalid token");
    }

    // Read the current role from MongoDB so promotion/demotion takes effect
    // immediately instead of trusting a potentially stale role in the JWT.
    const user = await User.findById(decoded.id).select("role isBlocked email name");
    if (!user) return sendResponse(res, 401, false, "Account no longer exists");
    if (user.isBlocked && user.role === "customer") return sendResponse(res, 403, false, "Your account has been blocked. Contact support.");

    req.user = { id: user._id.toString(), role: user.role, email: user.email, name: user.name };
    return next();
  } catch (error) {
    return sendResponse(res, 401, false, "Not authorized, token failed");
  }
};

export const admin = async (req, res, next) => {
  if (!req.user) return sendResponse(res, 403, false, "Administrator access only");
  if (req.user.role === "admin" || req.user.role === "superadmin") return next();
  try {
    const roleRecord = await RolePermission.findOne({ role: req.user.role }).select("isActive").lean();
    if (roleRecord && roleRecord.isActive !== false) return next();
  } catch (error) { return sendResponse(res, 500, false, "Unable to validate administrator role"); }
  return sendResponse(res, 403, false, "Administrator access only");
};

export const superadmin = (req, res, next) => {
  if (req.user?.role === "superadmin") return next();
  return sendResponse(res, 403, false, "Super administrator access only");
};

export const sellerOrAdmin = (req, res, next) => {
  if (req.user && (req.user.role === "seller" || ADMIN_ROLES.includes(req.user.role))) {
    return next();
  }
  return sendResponse(res, 403, false, "Seller or administrator access only");
};
