import Banner from "../models/banner.model.js";
import Campaign from "../models/campaign.model.js";
import { sendResponse } from "./auth.controller.js";

export const getActiveStorefrontBanners = async (_req, res) => {
  try {
    const now = new Date();
    const banners = await Banner.find({
      status: "Active",
      startDate: { $lte: now },
      endDate: { $gte: now },
      placement: { $in: [
        "Homepage Hero",
        "Homepage Secondary",
        "Promotional Banner",
        "Category Banner",
        "Mobile Banner"
      ] },
    })
      .select("title subtitle image placement device startDate endDate link campaignId")
      .sort({ placement: 1, startDate: -1 })
      .lean();

    // A banner linked to a campaign is only displayed while that campaign is active.
    const linkedCampaignIds = [...new Set(
      banners.map((banner) => banner.campaignId).filter(Boolean).map(String)
    )];
    const activeCampaigns = linkedCampaignIds.length
      ? await Campaign.find({
          _id: { $in: linkedCampaignIds },
          status: "Active",
          startDate: { $lte: now },
          endDate: { $gte: now },
        }).select("_id").lean()
      : [];
    const activeCampaignSet = new Set(activeCampaigns.map((campaign) => String(campaign._id)));
    const visibleBanners = banners.filter((banner) =>
      !banner.campaignId || activeCampaignSet.has(String(banner.campaignId))
    );

    return sendResponse(res, 200, true, "Active storefront banners fetched successfully", visibleBanners);
  } catch (error) {
    return sendResponse(res, 500, false, error.message);
  }
};
