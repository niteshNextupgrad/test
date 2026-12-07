import express from "express";
import { getStoreSettings } from "../controllers/commerce-workflow.controller.js";
import { trackBannerEvent } from "../controllers/admin/marketing.controller.js";
import { getActiveStorefrontBanners } from "../controllers/storefront.controller.js";

const router = express.Router();
router.get("/banners", getActiveStorefrontBanners);
router.get("/settings", getStoreSettings);
router.post("/banners/:id/events", trackBannerEvent);
export default router;
