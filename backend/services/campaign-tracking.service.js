import Order from "../models/order.model.js";
import Campaign from "../models/campaign.model.js";

/** Record an attributed conversion exactly once, after an order is actually placed/paid. */
export const recordCampaignConversion = async (orderOrId) => {
  const orderId = orderOrId?._id || orderOrId;
  if (!orderId) return false;

  const order = await Order.findOneAndUpdate(
    { _id: orderId, campaignId: { $ne: null }, campaignConversionTracked: { $ne: true } },
    { $set: { campaignConversionTracked: true } },
    { new: true }
  );

  if (!order) return false;

  try {
    await Campaign.updateOne(
      { _id: order.campaignId },
      { $inc: { conversions: 1, revenue: Number(order.totalPrice || 0) } }
    );
    return true;
  } catch (error) {
    // Allow a later webhook/retry to record the metric if the campaign update failed.
    await Order.updateOne({ _id: order._id }, { $set: { campaignConversionTracked: false } });
    throw error;
  }
};

/** Reverse a previously recorded conversion when an unpaid COD order is cancelled. */
export const reverseCampaignConversion = async (orderOrId) => {
  const orderId = orderOrId?._id || orderOrId;
  if (!orderId) return false;

  const order = await Order.findOneAndUpdate(
    { _id: orderId, campaignId: { $ne: null }, campaignConversionTracked: true },
    { $set: { campaignConversionTracked: false } },
    { new: true }
  );

  if (!order) return false;

  await Campaign.updateOne(
    { _id: order.campaignId },
    [
      {
        $set: {
          conversions: { $max: [0, { $subtract: [{ $ifNull: ["$conversions", 0] }, 1] }] },
          revenue: { $max: [0, { $subtract: [{ $ifNull: ["$revenue", 0] }, Number(order.totalPrice || 0)] }] }
        }
      }
    ]
  );
  return true;
};
