import test from 'node:test';
import assert from 'node:assert/strict';
import { getEffectiveProductPrice } from '../utils/product-pricing.js';

test('uses a valid base discounted price', () => {
  assert.equal(getEffectiveProductPrice({ price: 1000, discountedPrice: 800 }), 800);
});

test('ignores an invalid discount above the regular price', () => {
  assert.equal(getEffectiveProductPrice({ price: 1000, discountedPrice: 1200 }), 1000);
});

test('uses the lowest valid effective variant price', () => {
  assert.equal(getEffectiveProductPrice({
    price: 1000,
    discountedPrice: 900,
    variants: [
      { price: 1200, discountedPrice: 1100 },
      { price: 950, discountedPrice: 850 },
      { price: 700, discountedPrice: 800 },
    ],
  }), 700);
});

test('falls back to base price when variant prices are missing', () => {
  assert.equal(getEffectiveProductPrice({ price: 500, variants: [{ price: 0 }] }), 500);
});
