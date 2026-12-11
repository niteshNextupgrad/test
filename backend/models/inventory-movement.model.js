import mongoose from 'mongoose';
const inventoryMovementSchema = new mongoose.Schema({
  product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true, index: true },
  variantId: { type: mongoose.Schema.Types.ObjectId, default: null },
  sku: { type: String, default: '' },
  movementType: { type: String, enum: ['ADJUSTMENT', 'ORDER_RESERVED', 'ORDER_RELEASED', 'RETURN_RESTOCKED'], required: true, index: true },
  quantityDelta: { type: Number, required: true },
  previousStock: { type: Number, default: null },
  newStock: { type: Number, default: null },
  reference: { type: String, default: '' },
  note: { type: String, maxlength: 500, default: '' },
  actor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
}, { timestamps: true });
inventoryMovementSchema.index({ createdAt: -1 });
export default mongoose.model('InventoryMovement', inventoryMovementSchema);
