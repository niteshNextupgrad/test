import InventoryMovement from '../models/inventory-movement.model.js';

export const recordInventoryMovement = async ({
  productId, variantId = null,
  sku = '', movementType,
  quantityDelta, previousStock = null,
  newStock = null, reference = '',
  note = '', actor = null }) => {
  const delta = Number(quantityDelta);
  if (!productId || !Number.isFinite(delta) || delta === 0) return null;
  return InventoryMovement.create({
    product: productId, variantId,
    sku, movementType, quantityDelta: delta,
    previousStock, newStock,
    reference: String(reference || '').slice(0, 120), note: String(note || '').slice(0, 500), actor: actor || null
  });
};
