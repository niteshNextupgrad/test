import RolePermission from '../models/role-permission.model.js';
const DEFAULTS = {
  admin: ['dashboard.view','products.manage','categories.manage','brands.manage','orders.manage','customers.manage','reviews.manage','returns.manage','refunds.manage','campaigns.manage','banners.manage','newsletter.manage','reports.view','settings.manage','coupons.manage','inventory.manage','payments.manage'],
  product_manager: ['dashboard.view','products.manage','categories.manage','brands.manage','inventory.manage'],
  order_manager: ['dashboard.view','orders.manage','returns.manage','refunds.manage','customers.manage','payments.manage'],
  support_staff: ['dashboard.view','customers.manage','orders.manage','returns.manage','refunds.manage','reviews.manage'],
  marketing_manager: ['dashboard.view','campaigns.manage','banners.manage','newsletter.manage','coupons.manage','reports.view'],
};
const routePermission = (path) => {
  if (path.startsWith('/dashboard') || path.startsWith('/my-permissions')) return 'dashboard.view';
  if (path.startsWith('/products')) return 'products.manage';
  if (path.startsWith('/categories')) return 'categories.manage';
  if (path.startsWith('/brands')) return 'brands.manage';
  if (path.startsWith('/inventory')) return 'inventory.manage';
  if (path.startsWith('/orders')) return 'orders.manage';
  if (path.startsWith('/customers')) return 'customers.manage';
  if (path.startsWith('/reviews')) return 'reviews.manage';
  if (path.startsWith('/returns')) return 'returns.manage';
  if (path.startsWith('/refunds')) return 'refunds.manage';
  if (path.startsWith('/campaigns')) return 'campaigns.manage';
  if (path.startsWith('/banners')) return 'banners.manage';
  if (path.startsWith('/newsletter')) return 'newsletter.manage';
  if (path.startsWith('/coupons')) return 'coupons.manage';
  if (path.startsWith('/reports')) return 'reports.view';
  if (path.startsWith('/payments')) return 'payments.manage';
  if (path.startsWith('/settings')) return 'settings.manage';
  return null;
};
export const authorizeAdminPermission = async (req, res, next) => {
  if (req.user?.role === 'superadmin' || req.path.startsWith('/my-permissions')) return next();
  const permission = routePermission(req.baseUrl === '/api/payments' && req.method === 'PUT' ? '/payments' : req.baseUrl === '/api/payments' && req.path === '/' && req.method === 'GET' ? '/payments' : req.baseUrl === '/api/coupons' && !req.path.startsWith('/validate') ? '/coupons' : req.path);
  if (!permission) return res.status(403).json({ success: false, message: 'No permission is configured for this admin route' });
  try {
    const role = await RolePermission.findOne({ role: req.user.role }).select('permissions');
    const permissions = role?.permissions || DEFAULTS[req.user.role] || [];
    if (permissions.includes(permission)) return next();
    return res.status(403).json({ success: false, message: `Your role does not have ${permission} permission` });
  } catch (error) { return res.status(500).json({ success: false, message: error.message }); }
};
