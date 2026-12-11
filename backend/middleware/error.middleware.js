// Global Error Handler Middleware
export const errorHandler = (err, req, res, next) => {
  let error = { ...err };
  error.message = err.message;

  // Log error for debugging
  console.error("Error:", err.message);
  console.error("Stack:", err.stack);

  // Mongoose bad ObjectId
  if (err.name === "CastError") {
    const message = "Resource not found";
    error = { statusCode: 404, message };
  }

  // Mongoose duplicate key
  if (err.code === 11000) {
    const message = "Duplicate field value entered";
    error = { statusCode: 400, message };
  }

  // Mongoose validation error
  if (err.name === "ValidationError") {
    const message = Object.values(err.errors).map((val) => val.message);
    error = { statusCode: 400, message };
  }

  // JWT errors
  if (err.name === "JsonWebTokenError") {
    const message = "Invalid token";
    error = { statusCode: 401, message };
  }

  if (err.name === "TokenExpiredError") {
    const message = "Token expired";
    error = { statusCode: 401, message };
  }

  const statusCode = error.statusCode || 500;
  // Never leak internal error text to customers in production.
  const publicMessage = statusCode >= 500 && process.env.NODE_ENV === "production"
    ? "Something went wrong. Please try again."
    : error.message || "Server Error";

  res.status(statusCode).json({
    success: false,
    message: publicMessage,
    ...(process.env.NODE_ENV === "development" && { stack: err.stack })
  });
};

// 404 Not Found Handler
export const notFound = (req, res, next) => {
  const error = new Error(`Not found - ${req.originalUrl}`);
  error.statusCode = 404;
  next(error);
};
