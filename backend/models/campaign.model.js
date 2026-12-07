import mongoose from "mongoose";

const campaignSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 100 },
  description: { type: String, required: true, trim: true, maxlength: 1000 },
  type: { type: String, enum: ["Promotional", "Seasonal", "Acquisition", "Retention", "Brand Awareness"], default: "Promotional" },
  budget: { type: Number, required: true, min: 1 },
  startDate: { type: Date, required: true },
  endDate: { type: Date, required: true },
  targetAudience: { type: String, enum: ["All Customers", "New Customers", "Existing Customers"], default: "All Customers" },
  status: { type: String, enum: ["Active", "Scheduled", "Completed", "Inactive"], default: "Scheduled" },
  reach: { type: Number, default: 0, min: 0 },
  impressions: { type: Number, default: 0, min: 0 },
  clicks: { type: Number, default: 0, min: 0 },
  conversions: { type: Number, default: 0, min: 0 },
  spend: { type: Number, default: 0, min: 0 },
  revenue: { type: Number, default: 0, min: 0 },
}, { timestamps: true });

export default mongoose.models.Campaign || mongoose.model("Campaign", campaignSchema);
