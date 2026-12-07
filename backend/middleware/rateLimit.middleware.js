import rateLimit from "express-rate-limit";

// General API rate limit
export const apiLimiter = rateLimit({
  windowMs: 10 * 60 * 1000, // 10 minutes
  max: 150, // limit each IP to 150 requests per window
  message: {
    success: false,
    message: "Too many requests from this IP, please try again after 10 minutes"
  },
  standardHeaders: true,
  legacyHeaders: false
});

// Auth rate limit (stricter for login/register)
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 20, // limit each IP to 20 requests per window
  message: {
    success: false,
    message: "Too many authentication attempts, please try again after 15 minutes"
  },
  standardHeaders: true,
  legacyHeaders: false
});

// Password reset rate limit (very strict)
export const passwordResetLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 5, // limit each IP to 5 password reset requests per hour
  message: {
    success: false,
    message: "Too many password reset requests, please try again after 1 hour"
  },
  standardHeaders: true,
  legacyHeaders: false
});
