import mongoose from "mongoose";

const bannerSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, maxlength: 100 },
  subtitle: { type: String, trim: true, maxlength: 200, default: "" },
  image: { type: String, required: true, trim: true },
  placement: { type: String, enum: ["Homepage Hero", "Homepage Secondary", "Promotional Banner", "Category Banner", "Mobile Banner"], default: "Homepage Hero" },
  device: { type: String, enum: ["All Devices", "Desktop", "Mobile"], default: "All Devices" },
  startDate: { type: Date, required: true },
  endDate: { type: Date, required: true },
  status: { type: String, enum: ["Active", "Scheduled", "Inactive"], default: "Active" },
  link: { type: String, required: true, trim: true },
  campaignId: { type: mongoose.Schema.Types.ObjectId, ref: "Campaign", default: null },
}, { timestamps: true });

export default mongoose.models.Banner || mongoose.model("Banner", bannerSchema);
