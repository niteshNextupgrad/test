import StoreSetting from '../models/store-setting.model.js';
const EXEMPT = ['/api/admin', '/api/auth', '/api/contact', '/api/workflows', '/api/storefront/settings', '/api/payments/razorpay/webhook'];
export const enforceMaintenanceMode = async (req, res, next) => {
  if (EXEMPT.some((prefix) => req.originalUrl.startsWith(prefix))) return next();
  try {
    const setting = await StoreSetting.findOne({ key: 'maintenanceMode' }).select('value').lean();
    if (setting?.value === true) return res.status(503).json({ success: false, message: 'The store is temporarily under maintenance. Please try again later.' });
    return next();
  } catch (error) { return res.status(500).json({ success: false, message: 'Unable to verify store availability' }); }
};
