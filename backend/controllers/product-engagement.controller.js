import mongoose from 'mongoose';
import Product from '../models/product.model.js';
import ProductQuestion from '../models/product-question.model.js';
import PriceAlert from '../models/price-alert.model.js';
import { sendResponse } from './auth.controller.js';
import { createUserNotification } from '../services/notification.service.js';
import { getEffectiveProductPrice } from '../utils/product-pricing.js';

const validId = (id) => mongoose.isValidObjectId(id);


export const getProductQuestions = async (req, res) => {
  try {
    if (!validId(req.params.productId)) return sendResponse(res, 400, false, 'Invalid product ID');
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const limit = Math.min(30, Math.max(1, Number.parseInt(req.query.limit, 10) || 10));
    const filter = { product: req.params.productId, status: 'APPROVED' };
    const [items, total] = await Promise.all([
      ProductQuestion.find(filter).populate('user', 'name').populate('answeredBy', 'name').sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
      ProductQuestion.countDocuments(filter),
    ]);
    return res.json({ success: true, data: items, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
  } catch (error) { return sendResponse(res, 500, false, error.message); }
};

export const askProductQuestion = async (req, res) => {
  try {
    const question = String(req.body.question || '').trim();
    if (!validId(req.params.productId)) return sendResponse(res, 400, false, 'Invalid product ID');
    if (question.length < 8 || question.length > 1000) return sendResponse(res, 400, false, 'Question must contain 8 to 1000 characters');
    const product = await Product.findOne({ _id: req.params.productId, isActive: true, isAvailable: true }).select('_id seller name');
    if (!product) return sendResponse(res, 404, false, 'Product not found or unavailable');
    const item = await ProductQuestion.create({ product: product._id, user: req.user.id, question });
    return sendResponse(res, 201, true, 'Your question was submitted for review', item);
  } catch (error) { return sendResponse(res, 500, false, error.message); }
};

export const getSellerProductQuestions = async (req, res) => {
  try {
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, Number.parseInt(req.query.limit, 10) || 20));
    const products = await Product.find({ seller: req.user.id }).distinct('_id');
    const filter = { product: { $in: products } };
    if (req.query.status && ['PENDING', 'APPROVED', 'REJECTED'].includes(req.query.status)) filter.status = req.query.status;
    const [items, total] = await Promise.all([
      ProductQuestion.find(filter).populate('product', 'name images').populate('user', 'name').sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
      ProductQuestion.countDocuments(filter),
    ]);
    return res.json({ success: true, data: items, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
  } catch (error) { return sendResponse(res, 500, false, error.message); }
};

export const answerSellerProductQuestion = async (req, res) => {
  try {
    const answer = String(req.body.answer || '').trim();
    if (answer.length < 2 || answer.length > 2000) return sendResponse(res, 400, false, 'Answer must contain 2 to 2000 characters');
    const products = await Product.find({ seller: req.user.id }).distinct('_id');
    const item = await ProductQuestion.findOne({ _id: req.params.questionId, product: { $in: products }, status: { $ne: 'REJECTED' } });
    if (!item) return sendResponse(res, 404, false, 'Question not found for your products');
    item.answer = answer;
    item.answeredBy = req.user.id;
    item.answeredAt = new Date();
    // Seller answers become visible only after admin approval of the question.
    await item.save();
    return sendResponse(res, 200, true, 'Answer saved. It will appear publicly after question approval.', item);
  } catch (error) { return sendResponse(res, 500, false, error.message); }
};

export const getAdminProductQuestions = async (_req, res) => {
  try {
    const page = Math.max(1, Number.parseInt(_req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, Number.parseInt(_req.query.limit, 10) || 25));
    const filter = _req.query.status && ['PENDING', 'APPROVED', 'REJECTED'].includes(_req.query.status) ? { status: _req.query.status } : {};
    const [items, total] = await Promise.all([
      ProductQuestion.find(filter).populate('product', 'name seller').populate('user', 'name email').populate('answeredBy', 'name').sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
      ProductQuestion.countDocuments(filter),
    ]);
    return res.json({ success: true, data: items, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
  } catch (error) { return sendResponse(res, 500, false, error.message); }
};

export const moderateProductQuestion = async (req, res) => {
  try {
    const status = String(req.body.status || '').toUpperCase();
    if (!['APPROVED', 'REJECTED'].includes(status)) return sendResponse(res, 400, false, 'Status must be APPROVED or REJECTED');
    const item = await ProductQuestion.findByIdAndUpdate(req.params.questionId, { status }, { new: true });
    if (!item) return sendResponse(res, 404, false, 'Question not found');
    return sendResponse(res, 200, true, `Question ${status.toLowerCase()}`, item);
  } catch (error) { return sendResponse(res, 500, false, error.message); }
};

export const createPriceAlert = async (req, res) => {
  try {
    if (!validId(req.params.productId)) return sendResponse(res, 400, false, 'Invalid product ID');
    const targetPrice = Number(req.body.targetPrice);
    if (!Number.isFinite(targetPrice) || targetPrice <= 0) return sendResponse(res, 400, false, 'Enter a valid target price');
    const product = await Product.findOne({ _id: req.params.productId, isActive: true }).select('_id price discountedPrice variants');
    if (!product) return sendResponse(res, 404, false, 'Product not found');
    const currentPrice = getEffectiveProductPrice(product);
    if (targetPrice >= currentPrice) return sendResponse(res, 400, false, 'Target price must be lower than the current product price');
    const alert = await PriceAlert.findOneAndUpdate(
      { user: req.user.id, product: product._id },
      { targetPrice, isActive: true, notifiedAt: null, lastNotifiedPrice: null },
      { new: true, upsert: true, setDefaultsOnInsert: true, runValidators: true }
    );
    return sendResponse(res, 200, true, 'Price-drop alert saved', alert);
  } catch (error) { return sendResponse(res, 500, false, error.message); }
};

export const getMyPriceAlerts = async (req, res) => {
  try {
    const items = await PriceAlert.find({ user: req.user.id, isActive: true }).populate('product', 'name price discountedPrice images isActive').sort({ updatedAt: -1 }).lean();
    return sendResponse(res, 200, true, 'Price alerts fetched', items);
  } catch (error) { return sendResponse(res, 500, false, error.message); }
};

export const deleteMyPriceAlert = async (req, res) => {
  try {
    const item = await PriceAlert.findOneAndUpdate({ _id: req.params.alertId, user: req.user.id }, { isActive: false }, { new: true });
    if (!item) return sendResponse(res, 404, false, 'Price alert not found');
    return sendResponse(res, 200, true, 'Price alert removed');
  } catch (error) { return sendResponse(res, 500, false, error.message); }
};

export const notifyPriceDropSubscribers = async (product, oldPrice, newPrice) => {
  if (!(Number(newPrice) > 0 && Number(oldPrice) > Number(newPrice))) return;
  const alerts = await PriceAlert.find({ product: product._id, isActive: true, targetPrice: { $gte: Number(newPrice) } });
  for (const alert of alerts) {
    if (alert.lastNotifiedPrice !== null && Number(alert.lastNotifiedPrice) <= Number(newPrice)) continue;
    await createUserNotification({
      userId: alert.user,
      title: 'Price drop alert',
      message: `${product.name} is now available at ₹${Number(newPrice).toLocaleString('en-IN')}, reaching your target price.`,
      link: `/product/${product._id}`,
      dedupeKey: `price-alert:${alert._id}:${Number(newPrice)}`,
    });
    alert.lastNotifiedPrice = Number(newPrice);
    alert.notifiedAt = new Date();
    await alert.save();
  }
};
