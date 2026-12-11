import mongoose from 'mongoose';
import InventoryMovement from '../../models/inventory-movement.model.js';
import { sendResponse } from '../auth.controller.js';

export const getInventoryMovements = async (req, res) => {
  try {
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, Number.parseInt(req.query.limit, 10) || 25));
    const filter = {};
    if (req.query.product && mongoose.isValidObjectId(req.query.product)) filter.product = req.query.product;
    if (['ADJUSTMENT', 'ORDER_RESERVED', 'ORDER_RELEASED', 'RETURN_RESTOCKED'].includes(req.query.type)) filter.movementType = req.query.type;
    if (req.query.from || req.query.to) {
      filter.createdAt = {};
      if (req.query.from && !Number.isNaN(Date.parse(req.query.from))) filter.createdAt.$gte = new Date(req.query.from);
      if (req.query.to && !Number.isNaN(Date.parse(req.query.to))) { const end = new Date(req.query.to); end.setHours(23, 59, 59, 999); filter.createdAt.$lte = end; }
    }
    const [items, total] = await Promise.all([
      InventoryMovement.find(filter).populate('product', 'name brand').populate('actor', 'name email').sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
      InventoryMovement.countDocuments(filter),
    ]);
    return sendResponse(res, 200, true, 'Inventory movement history fetched', { items, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
  } catch (error) { return sendResponse(res, 500, false, error.message); }
};
