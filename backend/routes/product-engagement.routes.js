import express from 'express';
import { protect, sellerOrAdmin } from '../middleware/auth.middleware.js';
import {
  getProductQuestions, askProductQuestion, getSellerProductQuestions,
  answerSellerProductQuestion,
  createPriceAlert, getMyPriceAlerts, deleteMyPriceAlert,
} from '../controllers/product-engagement.controller.js';

const router = express.Router();
router.get('/products/:productId/questions', getProductQuestions);
router.post('/products/:productId/questions', protect, askProductQuestion);
router.post('/products/:productId/price-alert', protect, createPriceAlert);
router.get('/price-alerts/me', protect, getMyPriceAlerts);
router.delete('/price-alerts/:alertId', protect, deleteMyPriceAlert);
router.get('/seller/questions', protect, sellerOrAdmin, getSellerProductQuestions);
router.post('/seller/questions/:questionId/answer', protect, sellerOrAdmin, answerSellerProductQuestion);
export default router;
