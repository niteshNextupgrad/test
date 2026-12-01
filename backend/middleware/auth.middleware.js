import jwt from "jsonwebtoken";

// Helper: standard response
const sendResponse = (res, statusCode, success, message) => {
  return res.status(statusCode).json({
    success,
    message
  });
};

// Protect routes - require authentication (token from cookie)
export const protect = async (req, res, next) => {
  let token = req.cookies.accessToken;

  if (!token) {
    return sendResponse(res, 401, false, "Not authorized, no token");
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_ACCESS_SECRET || "access_secret");

    if (decoded.type !== "access") {
      return sendResponse(res, 401, false, "Invalid token type");
    }

    req.user = { id: decoded.id, role: decoded.role };
    next();
  } catch (error) {
    return sendResponse(res, 401, false, "Not authorized, token failed");
  }
};

// Admin only middleware
export const admin = (req, res, next) => {
  if (req.user && req.user.role === "admin") {
    next();
  } else {
    return sendResponse(res, 403, false, "Admin access only");
  }
};

// Seller or Admin access
export const sellerOrAdmin = (req, res, next) => {
  if (req.user && (req.user.role === "seller" || req.user.role === "admin")) {
    next();
  } else {
    return sendResponse(res, 403, false, "Seller or Admin access only");
  }
};
