import Banner from "../models/banner.model.js";
import { sendResponse } from "./auth.controller.js";

export const getActiveStorefrontBanners = async (_req, res) => {
  try {
    const now = new Date();
    const banners = await Banner.find({
      status: "Active",
      startDate: { $lte: now },
      endDate: { $gte: now },
      placement: { $in: ["Homepage Hero", "Homepage Secondary", "Promotional Banner"] },
    }).select("title subtitle image placement device startDate endDate link campaignId").sort({ startDate: -1 }).lean();
    return sendResponse(res, 200, true, "Active storefront banners fetched successfully", banners);
  } catch (error) {
    return sendResponse(res, 500, false, error.message);
  }
};
