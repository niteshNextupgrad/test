import mongoose from "mongoose";
import bcrypt from "bcryptjs";

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true },
  password: { type: String, required: true, minlength: 6 },
  role: {
    type: String,
    trim: true,
    lowercase: true,
    default: "customer"
  },
  mobile: { type: String },
  avatar: { type: String },
  googleId: { type: String, sparse: true, unique: true },
  authProviders: { type: [String], default: ["password"] },
  isVerified: { type: Boolean, default: false },
  isBlocked: { type: Boolean, default: false },
  resetPasswordToken: String,
  resetPasswordExpire: Date,
  pushSubscriptions: [{ endpoint: { type: String, required: true }, expirationTime: Number, keys: { p256dh: String, auth: String } }],
  refreshTokens: [{
    token: { type: String, required: true },
    createdAt: { type: Date, default: Date.now },
    expiresAt: { type: Date, required: true }
  }]
}, { timestamps: true });

// Encrypt password using bcrypt (runs automatically on save/create)
userSchema.pre("save", async function () {
  if (!this.isModified("password")) {
    return;
  }

  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

// Remove expired refresh tokens
userSchema.methods.cleanExpiredTokens = function () {
  const now = new Date();
  this.refreshTokens = this.refreshTokens.filter(
    (token) => token.expiresAt > now
  );
};

// Add refresh token
userSchema.methods.addRefreshToken = function (token, expiresInDays = 7) {
  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + expiresInDays);

  this.cleanExpiredTokens();
  this.refreshTokens.push({ token, expiresAt });
  // Keep only the newest sessions so the array cannot grow without limit.
  if (this.refreshTokens.length > 10) this.refreshTokens = this.refreshTokens.slice(-10);
  return this.save();
};

// Remove specific refresh token
userSchema.methods.removeRefreshToken = function (token) {
  this.refreshTokens = this.refreshTokens.filter((t) => t.token !== token);
  return this.save();
};

// Remove all refresh tokens (logout all devices)
userSchema.methods.removeAllRefreshTokens = function () {
  this.refreshTokens = [];
  return this.save();
};

const User = mongoose.model("User", userSchema);
export default User;