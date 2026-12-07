import { sendResponse } from "./auth.controller.js";
import { sendContactMessageEmail } from "../utils/email.service.js";

export const createContactMessage = async (req, res) => {
  try {
    const name = String(req.body.name || "").trim();
    const email = String(req.body.email || "").trim().toLowerCase();
    const topic = String(req.body.topic || "").trim();
    const message = String(req.body.message || "").trim();
    if (name.length < 2 || name.length > 100) return sendResponse(res, 400, false, "Enter a valid name");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return sendResponse(res, 400, false, "Enter a valid email address");
    if (!topic || topic.length > 80) return sendResponse(res, 400, false, "Select a valid topic");
    if (message.length < 10 || message.length > 5000) return sendResponse(res, 400, false, "Message must be between 10 and 5000 characters");
    const result = await sendContactMessageEmail({ name, email, topic, message });
    if (!result.success) return sendResponse(res, 503, false, "Contact email is temporarily unavailable. Please try again later.");
    return sendResponse(res, 200, true, "Your message has been sent successfully");
  } catch (error) { return sendResponse(res, 500, false, "Unable to send your message"); }
};
