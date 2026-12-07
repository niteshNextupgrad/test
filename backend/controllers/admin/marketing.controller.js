import Campaign from "../../models/campaign.model.js";
import Banner from "../../models/banner.model.js";

const send = (res, status, success, message, data = null) => res.status(status).json({ success, message, data });
const validDateRange = (start, end) => start && end && !Number.isNaN(new Date(start).getTime()) && !Number.isNaN(new Date(end).getTime()) && new Date(end) >= new Date(start);

export const getCampaigns = async (_req, res) => { try { const items = await Campaign.find({}).sort({ createdAt: -1 }); return res.json({ success: true, data: items }); } catch (error) { return send(res, 500, false, error.message); } };
export const createCampaign = async (req, res) => {
  try {
    const { name, description, type, budget, spend = 0, startDate, endDate, targetAudience, status } = req.body;
    if (!String(name || "").trim() || String(description || "").trim().length < 5) return send(res, 400, false, "Campaign name and a description of at least 5 characters are required");
    if (!Number.isFinite(Number(budget)) || Number(budget) <= 0) return send(res, 400, false, "Budget must be greater than zero");
    if (!validDateRange(startDate, endDate)) return send(res, 400, false, "Campaign end date must be on or after the start date");
    if (!Number.isFinite(Number(spend)) || Number(spend) < 0) return send(res, 400, false, "Spend cannot be negative");
    const item = await Campaign.create({ name: String(name).trim(), description: String(description).trim(), type, budget: Number(budget), spend: Number(spend), startDate, endDate, targetAudience, status });
    return send(res, 201, true, "Campaign created successfully", item);
  } catch (error) { return send(res, 400, false, error.message); }
};
export const updateCampaign = async (req, res) => {
  try {
    const item = await Campaign.findById(req.params.id);
    if (!item) return send(res, 404, false, "Campaign not found");
    const next = { ...item.toObject(), ...req.body };
    if (!String(next.name || "").trim() || String(next.description || "").trim().length < 5) return send(res, 400, false, "Campaign name and a description of at least 5 characters are required");
    if (!Number.isFinite(Number(next.budget)) || Number(next.budget) <= 0) return send(res, 400, false, "Budget must be greater than zero");
    if (!validDateRange(next.startDate, next.endDate)) return send(res, 400, false, "Campaign end date must be on or after the start date");
    if (next.spend !== undefined && (!Number.isFinite(Number(next.spend)) || Number(next.spend) < 0)) return send(res, 400, false, "Spend cannot be negative");
    const allowed = ["name", "description", "type", "budget", "spend", "startDate", "endDate", "targetAudience", "status"];
    for (const key of allowed) if (req.body[key] !== undefined) item[key] = req.body[key];
    Object.assign(item, { name: String(next.name).trim(), description: String(next.description).trim(), budget: Number(next.budget), spend: Number(next.spend || 0) });
    await item.save(); return send(res, 200, true, "Campaign updated successfully", item);
  } catch (error) { return send(res, 400, false, error.message); }
};
export const deleteCampaign = async (req, res) => { try { const item = await Campaign.findByIdAndDelete(req.params.id); if (!item) return send(res, 404, false, "Campaign not found"); return send(res, 200, true, "Campaign deleted successfully"); } catch (error) { return send(res, 500, false, error.message); } };

export const getBanners = async (_req, res) => { try { const items = await Banner.find({}).populate("campaignId", "name").sort({ createdAt: -1 }); return res.json({ success: true, data: items }); } catch (error) { return send(res, 500, false, error.message); } };
const validateBanner = (body) => {
  if (!String(body.title || "").trim()) return "Banner title is required";
  if (!/^https?:\/\//i.test(String(body.image || ""))) return "Banner image must be a valid HTTP(S) URL";
  const link = String(body.link || "");
  if (!(link.startsWith("/") || /^https?:\/\//i.test(link))) return "Banner destination must be an internal path or HTTP(S) URL";
  if (!validDateRange(body.startDate, body.endDate)) return "Banner end date must be on or after the start date";
  return null;
};
export const createBanner = async (req, res) => { try { const error = validateBanner(req.body); if (error) return send(res, 400, false, error); if (req.body.campaignId && !await Campaign.exists({ _id: req.body.campaignId })) return send(res, 400, false, "Linked campaign was not found"); const payload = { ...req.body, campaignId: req.body.campaignId || null }; const item = await Banner.create(payload); return send(res, 201, true, "Banner created successfully", item); } catch (error) { return send(res, 400, false, error.message); } };
export const updateBanner = async (req, res) => { try { const item = await Banner.findById(req.params.id); if (!item) return send(res, 404, false, "Banner not found"); const next = { ...item.toObject(), ...req.body }; const error = validateBanner(next); if (error) return send(res, 400, false, error); if (next.campaignId && !await Campaign.exists({ _id: next.campaignId })) return send(res, 400, false, "Linked campaign was not found"); Object.assign(item, req.body, { campaignId: next.campaignId || null }); await item.save(); return send(res, 200, true, "Banner updated successfully", item); } catch (error) { return send(res, 400, false, error.message); } };
export const deleteBanner = async (req, res) => { try { const item = await Banner.findByIdAndDelete(req.params.id); if (!item) return send(res, 404, false, "Banner not found"); return send(res, 200, true, "Banner deleted successfully"); } catch (error) { return send(res, 500, false, error.message); } };


export const trackBannerEvent = async (req, res) => {
  try {
    const { event } = req.body; const field = { impression: 'impressions', click: 'clicks', conversion: 'conversions' }[event];
    if (!field) return send(res, 400, false, 'Invalid campaign event');
    const banner = await Banner.findOne({ _id: req.params.id, status: 'Active', startDate: { $lte: new Date() }, endDate: { $gte: new Date() } });
    if (!banner?.campaignId) return send(res, 404, false, 'Banner is not linked to an active campaign');
    const campaign = await Campaign.findOne({ _id: banner.campaignId, status: 'Active', startDate: { $lte: new Date() }, endDate: { $gte: new Date() } });
    if (!campaign) return send(res, 404, false, 'Linked campaign is not active');
    const inc = { [field]: 1 };
    await Campaign.updateOne({ _id: campaign._id }, { $inc: inc });
    return send(res, 200, true, 'Campaign event recorded');
  } catch (error) { return send(res, 500, false, error.message); }
};
