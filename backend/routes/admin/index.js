import express from "express";
import { protect, admin, superadmin } from "../../middleware/auth.middleware.js";
import { authorizeAdminPermission } from "../../middleware/role-permission.middleware.js";
import { adminGetReturns, adminUpdateReturn, adminGetRefunds, adminUpdateRefund, getAuditLogs, getStoreSettings, updateStoreSettings, adminGetNewsletter, adminDeleteNewsletter, adminSendNewsletter, getRolePermissions, updateRolePermissions, getMyRolePermissions, createAdminRole, renameAdminRole, deleteAdminRole } from "../../controllers/commerce-workflow.controller.js";
import { getUsers, getUser, updateUser, deleteUser, getCustomers, updateCustomerStatus, getCustomerSupportDetails, updateCustomerDetails } from "../../controllers/admin/user.controller.js";
import { getAdminReviews, updateAdminReviewStatus } from "../../controllers/admin/review.controller.js";
import { getAdminProductQuestions, moderateProductQuestion } from "../../controllers/product-engagement.controller.js";
import { getInventoryMovements } from "../../controllers/admin/inventory.controller.js";
import { getProducts, createProduct, updateProduct, deleteProduct, updateProductStock, getProductStats, exportProductsCsv, importProductsCsv } from "../../controllers/admin/product.controller.js";
import { getCategories, createCategory, updateCategory, deleteCategory } from "../../controllers/admin/category.controller.js";
import { getBrands, createBrand, updateBrand, deleteBrand } from "../../controllers/admin/brand.controller.js";
import { getOrders, getOrder } from "../../controllers/admin/order.controller.js";
import { updateOrderStatus } from "../../controllers/order.controller.js";
import Order from "../../models/order.model.js";
import User from "../../models/user.model.js";
import Product from "../../models/product.model.js";
import Category from "../../models/category.model.js";
import { getCampaigns, createCampaign, updateCampaign, deleteCampaign, getBanners, createBanner, updateBanner, deleteBanner } from "../../controllers/admin/marketing.controller.js";

import upload from "../../middleware/upload.middleware.js";
import { uploadImage, uploadImages } from "../../controllers/upload.controller.js";
const router = express.Router();
router.use(protect, admin, authorizeAdminPermission);

router.get("/my-permissions", getMyRolePermissions);

router.get("/dashboard", async (_req, res) => {
  try {
    const [users, products, categories, orders, revenue] = await Promise.all([
      User.countDocuments({ role: "customer" }), Product.countDocuments(), Category.countDocuments(),
      Order.countDocuments(), Order.aggregate([
        { $match: { isPaid: true, orderStatus: { $ne: "CANCELLED" } } },
        { $lookup: { from: "refunds", let: { orderId: "$_id" }, pipeline: [ { $match: { $expr: { $and: [ { $eq: ["$order", "$$orderId"] }, { $eq: ["$status", "PROCESSED"] } ] } } }, { $group: { _id: null, total: { $sum: "$amount" } } } ], as: "processedRefunds" } },
        { $addFields: { netRevenue: { $max: [0, { $subtract: ["$totalPrice", { $ifNull: [{ $arrayElemAt: ["$processedRefunds.total", 0] }, 0] }] }] } } },
        { $group: { _id: null, total: { $sum: "$netRevenue" } } }
      ]),
    ]);
    return res.json({ success: true, data: { customers: users, products, categories, orders, revenue: revenue[0]?.total || 0 } });
  } catch (error) { return res.status(500).json({ success: false, message: error.message }); }
});

router.get("/customers", getCustomers);
router.get("/customers/:id/support", getCustomerSupportDetails);
router.put("/customers/:id", updateCustomerDetails);
router.patch("/customers/:id/status", updateCustomerStatus);
router.get("/reviews", getAdminReviews);
router.patch("/reviews/:id/status", updateAdminReviewStatus);
router.get("/questions", getAdminProductQuestions);
router.patch("/questions/:questionId", moderateProductQuestion);

// Admin users: only superadmins can change or delete accounts/roles.
router.get("/users", superadmin, getUsers);
router.get("/users/:id", superadmin, getUser);
router.put("/users/:id", superadmin, updateUser);
router.delete("/users/:id", superadmin, deleteUser);

router.get("/inventory/movements", getInventoryMovements);
router.get("/products/stats", getProductStats);
router.get("/products/export.csv", exportProductsCsv);
router.post("/products/import.csv", express.text({ type: ["text/csv", "text/plain"], limit: "5mb" }), (req, _res, next) => { req.body = { csv: req.body }; next(); }, importProductsCsv);

router.post("/products/upload", upload.array("images", 10), uploadImages);
router.post("/products/upload-single", upload.single("image"), uploadImage);
router.route("/products").get(getProducts).post(createProduct);
router.patch("/products/:id/stock", updateProductStock);
router.route("/products/:id").put(updateProduct).delete(deleteProduct);

router.route("/categories").get(getCategories).post(createCategory);
router.route("/categories/:id").put(updateCategory).delete(deleteCategory);

router.post(
  "/brands/upload",
  upload.single("image"),
  uploadImage
);
router.route("/brands").get(getBrands).post(createBrand);
router.route("/brands/:id").put(updateBrand).delete(deleteBrand);

router.route("/campaigns").get(getCampaigns).post(createCampaign);
router.route("/campaigns/:id").put(updateCampaign).delete(deleteCampaign);

router.post(
  "/banners/upload",
  upload.single("image"),
  uploadImage
);
router.route("/banners").get(getBanners).post(createBanner);
router.route("/banners/:id").put(updateBanner).delete(deleteBanner);

router.get("/orders", getOrders);
router.get("/orders/:id", getOrder);
router.put("/orders/:id/status", updateOrderStatus);

router.get("/returns", adminGetReturns);
router.patch("/returns/:id", adminUpdateReturn);
router.get("/refunds", adminGetRefunds);
router.patch("/refunds/:id", adminUpdateRefund);
router.get("/audit-logs", superadmin, getAuditLogs);
router.get("/settings", getStoreSettings);
router.put("/settings", updateStoreSettings);
router.get("/newsletter", adminGetNewsletter);
router.post("/newsletter/send", adminSendNewsletter);
router.delete("/newsletter/:id", adminDeleteNewsletter);
router.get("/role-permissions", superadmin, getRolePermissions);
router.put("/role-permissions", superadmin, updateRolePermissions);
router.post("/roles", superadmin, createAdminRole);
router.patch("/roles/:role", superadmin, renameAdminRole);
router.delete("/roles/:role", superadmin, deleteAdminRole);

router.get("/reports/summary", async (_req, res) => {
  try {
    const [orders, revenue, customers, products, topProducts, orderStatuses] = await Promise.all([
      Order.countDocuments(),
      Order.aggregate([
        { $match: { isPaid: true, orderStatus: { $ne: "CANCELLED" } } },
        { $lookup: { from: "refunds", let: { orderId: "$_id" }, pipeline: [ { $match: { $expr: { $and: [ { $eq: ["$order", "$$orderId"] }, { $eq: ["$status", "PROCESSED"] } ] } } }, { $group: { _id: null, total: { $sum: "$amount" } } } ], as: "processedRefunds" } },
        { $addFields: { netRevenue: { $max: [0, { $subtract: ["$totalPrice", { $ifNull: [{ $arrayElemAt: ["$processedRefunds.total", 0] }, 0] }] }] } } },
        { $group: { _id: null, revenue: { $sum: "$netRevenue" } } }
      ]),
      User.countDocuments({ role: "customer" }),
      Product.countDocuments(),
      Order.aggregate([{ $match: { isPaid: true, orderStatus: { $ne: "CANCELLED" } } }, { $unwind: "$orderItems" }, { $group: { _id: "$orderItems.productId", name: { $first: "$orderItems.name" }, sold: { $sum: "$orderItems.quantity" }, revenue: { $sum: { $multiply: ["$orderItems.price", "$orderItems.quantity"] } } } }, { $sort: { sold: -1 } }, { $limit: 5 }]),
      Order.aggregate([{ $group: { _id: "$orderStatus", count: { $sum: 1 } } }]),
    ]);
    return res.json({ success: true, data: { orders, revenue: revenue[0]?.revenue || 0, customers, products, topProducts, orderStatuses } });
  } catch (error) { return res.status(500).json({ success: false, message: error.message }); }
});

export default router;
