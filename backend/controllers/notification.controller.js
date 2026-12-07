import Notification from '../models/notification.model.js';
import User from '../models/user.model.js';
import { sendResponse } from './auth.controller.js';

export const getMyNotifications = async (req, res) => {
  try {
    const items = await Notification.find({ user: req.user.id }).sort({ createdAt: -1 }).limit(50).lean();
    const unreadCount = await Notification.countDocuments({ user: req.user.id, readAt: null });
    return sendResponse(res, 200, true, 'Notifications fetched', { items, unreadCount });
  } catch (error) { return sendResponse(res, 500, false, error.message); }
};

export const markNotificationRead = async (req, res) => {
  try {
    const item = await Notification.findOneAndUpdate({ _id: req.params.id, user: req.user.id }, { $set: { readAt: new Date() } }, { new: true });
    if (!item) return sendResponse(res, 404, false, 'Notification not found');
    return sendResponse(res, 200, true, 'Notification marked as read', item);
  } catch (error) { return sendResponse(res, 400, false, error.message); }
};

export const markAllNotificationsRead = async (req, res) => {
  try {
    await Notification.updateMany({ user: req.user.id, readAt: null }, { $set: { readAt: new Date() } });
    return sendResponse(res, 200, true, 'All notifications marked as read');
  } catch (error) { return sendResponse(res, 500, false, error.message); }
};

export const savePushSubscription = async (req, res) => {
  try {
    const subscription = req.body;
    if (!subscription?.endpoint || !subscription?.keys?.p256dh || !subscription?.keys?.auth) return sendResponse(res, 400, false, 'Invalid push subscription');
    await User.updateOne({ _id: req.user.id }, { $pull: { pushSubscriptions: { endpoint: subscription.endpoint } } });
    await User.updateOne({ _id: req.user.id }, { $push: { pushSubscriptions: subscription } });
    return sendResponse(res, 200, true, 'Push notifications enabled');
  } catch (error) { return sendResponse(res, 500, false, error.message); }
};

export const removePushSubscription = async (req, res) => {
  try {
    await User.updateOne({ _id: req.user.id }, { $pull: { pushSubscriptions: { endpoint: req.body.endpoint } } });
    return sendResponse(res, 200, true, 'Push subscription removed');
  } catch (error) { return sendResponse(res, 500, false, error.message); }
};
