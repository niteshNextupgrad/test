export const getEffectiveProductPrice = (product = {}) => {
  const variants = Array.isArray(product.variants) ? product.variants : [];
  if (variants.length) {
    const prices = variants.map((variant) => {
      const regular = Number(variant.price || product.price || 0);
      const sale = Number(variant.discountedPrice || (regular === Number(product.price) ? product.discountedPrice : 0));
      return sale > 0 && sale < regular ? sale : regular;
    }).filter((value) => Number.isFinite(value) && value > 0);
    if (prices.length) return Math.min(...prices);
  }
  const regular = Number(product.price || 0);
  const sale = Number(product.discountedPrice || 0);
  return sale > 0 && sale < regular ? sale : regular;
};
