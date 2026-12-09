export function getProductDisplayPricing(product = {}) {
  const basePrice = Number(product.price) || 0;
  const baseDiscount = Number(product.discountedPrice);
  const variants = Array.isArray(product.variants) ? product.variants : [];

  const optionPrices = variants.map((variant) => {
    const regular = Number(variant?.price ?? basePrice);
    const hasOwnPrice = variant?.price !== undefined && variant?.price !== null && variant?.price !== '';
    const requestedDiscount = variant?.discountedPrice ?? (!hasOwnPrice || regular === basePrice ? baseDiscount : null);
    const discount = Number(requestedDiscount);
    const sale = Number.isFinite(discount) && discount > 0 && discount < regular;
    return { price: sale ? discount : regular, oldPrice: sale ? regular : null };
  }).filter((item) => Number.isFinite(item.price) && item.price > 0);

  if (optionPrices.length) {
    optionPrices.sort((a, b) => a.price - b.price);
    return { ...optionPrices[0], pricePrefix: 'From ' };
  }

  const hasDiscount = Number.isFinite(baseDiscount) && baseDiscount > 0 && baseDiscount < basePrice;
  return {
    price: hasDiscount ? baseDiscount : basePrice,
    oldPrice: hasDiscount ? basePrice : null,
    pricePrefix: '',
  };
}

export function getProductDisplayStock(product = {}) {
  if (product.isAvailable === false) return 0;
  const variants = Array.isArray(product.variants) ? product.variants : [];
  if (variants.length) return variants.reduce((total, variant) => total + Math.max(0, Number(variant.stock) || 0), 0);
  return Math.max(0, Number(product.stock) || 0);
}
