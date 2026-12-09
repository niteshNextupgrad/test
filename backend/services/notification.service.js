import Notification from '../models/notification.model.js';
import User from '../models/user.model.js';
import webpush from 'web-push';

let vapidConfigured = false;
const configurePush = () => {
  if (vapidConfigured) return true;
  const { VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT } = process.env;
  if (!VAPID_PUBLIC_KEY || !VAPID_PRIVATE_KEY) return false;
  webpush.setVapidDetails(VAPID_SUBJECT || 'mailto:support@example.com', VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY);
  vapidConfigured = true;
  return true;
};

export const createUserNotification = async ({ userId, title, message, link = '/profile/notifications', orderId = null, dedupeKey = null }) => {
  if (!userId) return null;
  try {
    let notification = null;
    let shouldPush = true;
    if (dedupeKey) {
      notification = await Notification.findOne({ dedupeKey });
      if (notification) shouldPush = false;
    }
    if (!notification) {
      try {
        notification = await Notification.create({ user: userId, title, message, link, order: orderId, ...(dedupeKey ? { dedupeKey } : {}) });
      } catch (error) {
        if (dedupeKey && error.code === 11000) {
          notification = await Notification.findOne({ dedupeKey });
          shouldPush = false;
        } else throw error;
      }
    }
    if (shouldPush && notification && configurePush()) {
      const user = await User.findById(userId).select('pushSubscriptions');
      const subscriptions = user?.pushSubscriptions || [];
      const payload = JSON.stringify({ title, body: message, url: link, notificationId: String(notification._id) });
      for (const subscription of subscriptions) {
        try { await webpush.sendNotification(subscription, payload); }
        catch (error) {
          if (error.statusCode === 404 || error.statusCode === 410) {
            await User.updateOne({ _id: userId }, { $pull: { pushSubscriptions: { endpoint: subscription.endpoint } } });
          } else console.error('Push delivery failed:', error.message);
        }
      }
    }
    return notification;
  } catch (error) {
    console.error('Could not create customer notification:', error.message);
    return null;
  }
};

export const notifyOrderStatus = async (order, status, previousStatus = '', changedBy = 'store') => {
  if (!order?.user || status === previousStatus) return null;
  const labels = {
    PENDING: ['Order placed', 'Your order has been placed and is awaiting confirmation.'],
    CONFIRMED: ['Order confirmed', 'Good news! Your order has been confirmed.'],
    PROCESSING: ['Order being prepared', 'Your order is being prepared for dispatch.'],
    PACKED: ['Order packed', 'Your order has been packed and is ready for dispatch.'],
    SHIPPED: ['Order shipped', 'Your order is on its way.'],
    OUT_FOR_DELIVERY: ['Out for delivery', 'Your order is with the delivery partner and is due to arrive soon.'],
    DELIVERED: ['Order delivered', 'Your order has been delivered. Enjoy your purchase!'],
    CANCELLED: changedBy === 'customer' ? ['Order cancelled', 'You cancelled this order.'] : ['Order cancelled by the store', 'The store team has cancelled your order. Open order details for more information.'],
  };
  const [title, message] = labels[status] || ['Order updated', `Your order status is now ${status}.`];
  return createUserNotification({ userId: order.user, title, message, link: `/profile/orders/${order._id}`, orderId: order._id, dedupeKey: `order:${order._id}:status:${status}` });
};
