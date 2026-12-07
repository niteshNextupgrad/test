import express from "express";
import { createContactMessage } from "../controllers/contact.controller.js";
import { passwordResetLimiter } from "../middleware/rateLimit.middleware.js";
const router = express.Router();
router.post("/", passwordResetLimiter, createContactMessage);
export default router;
