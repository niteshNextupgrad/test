'use client';

import { useEffect, useMemo, useState } from 'react';
import { Minus, Plus, ShoppingBag, Heart, Check } from 'lucide-react';
import { toast } from 'sonner';
import {
  addToCart,
  addToWishlist,
  removeFromWishlist,
  checkWishlist,
} from '@/services/api';
import { dispatchCartUpdated } from '@/store/cart-store';

const isMongoId = (value) => /^[a-f\d]{24}$/i.test(String(value || ''));

const money = (value) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Number(value) || 0);

const OPTION_FIELDS = ['color', 'size', 'material', 'unit', 'value'];

function effectivePrice(variant, basePrice, baseDiscount) {
  const price = Number(variant?.price ?? basePrice ?? 0);
  const hasOwnPrice =
    variant?.price !== undefined &&
    variant?.price !== null &&
    variant?.price !== '';

  const discountValue =
    variant?.discountedPrice ??
    (!hasOwnPrice || price === Number(basePrice) ? baseDiscount : null);

  const discounted = Number(discountValue);

  return Number.isFinite(discounted) && discounted > 0 && discounted < price
    ? discounted
    : price;
}

function getConfigurationKey(variant) {
  const value = String(variant?.value ?? '').trim().toLowerCase();
  const unit = String(variant?.unit ?? '').trim().toLowerCase();

  if (value || unit) return `value:${value}|unit:${unit}`;

  return `label:${String(variant?.label ?? '').trim().toLowerCase()}`;
}

function getConfigurationLabel(variant) {
  const value = String(variant?.value ?? '').trim();
  const unit = String(variant?.unit ?? '').trim();

  if (value && unit) {
    const compactUnits = new Set(['gb', 'tb', 'mb', 'ghz', 'mhz']);
    return `${value}${compactUnits.has(unit.toLowerCase()) ? '' : ' '}${unit}`;
  }

  if (value || unit) return `${value}${unit ? ` ${unit}` : ''}`.trim();

  return String(variant?.label || variant?.sku || 'Option').trim();
}

export default function ProductActions({
  productId,
  maxStock = 0,
  variants = [],
  productPrice = 0,
  productDiscountedPrice = null,
}) {
  const allVariants = Array.isArray(variants) ? variants : [];

  const availableVariants = useMemo(
    () => allVariants.filter((item) => Number(item.stock ?? 0) > 0),
    [allVariants]
  );

  const [selectedVariantId, setSelectedVariantId] = useState(
    () => availableVariants[0]?._id || allVariants[0]?._id || ''
  );
  const [selectedOptions, setSelectedOptions] = useState(() =>
    Object.fromEntries(
      OPTION_FIELDS.map((key) => [key, availableVariants[0]?.[key] || ''])
    )
  );
  const [qty, setQty] = useState(1);
  const [liked, setLiked] = useState(false);
  const [added, setAdded] = useState(false);
  const [adding, setAdding] = useState(false);

  const selectedVariant =
    allVariants.find(
      (item) => String(item._id) === String(selectedVariantId)
    ) ||
    availableVariants[0] ||
    allVariants[0] ||
    null;

  const options = useMemo(
    () =>
      Object.fromEntries(
        OPTION_FIELDS.map((key) => [
          key,
          [...new Set(availableVariants.map((item) => item[key]).filter(Boolean))],
        ])
      ),
    [availableVariants]
  );

  const configurationChoices = useMemo(() => {
    const grouped = new Map();
    const hasConfigurationDimension = availableVariants.some(
      (variant) =>
        String(variant?.value ?? '').trim() ||
        String(variant?.unit ?? '').trim()
    );

    if (!hasConfigurationDimension) return [];

    availableVariants.forEach((variant) => {
      const key = getConfigurationKey(variant);
      if (!key || key === 'label:') return;

      if (!grouped.has(key)) {
        grouped.set(key, {
          key,
          label: getConfigurationLabel(variant),
          variants: [],
        });
      }

      grouped.get(key).variants.push(variant);
    });

    return [...grouped.values()];
  }, [availableVariants]);

  const selectVariant = (variant) => {
    if (!variant) return;
    setSelectedVariantId(String(variant._id || ''));
    setSelectedOptions(
      Object.fromEntries(
        OPTION_FIELDS.map((field) => [field, variant[field] || ''])
      )
    );
    setQty(1);
  };

  const chooseOption = (key, value) => {
    const candidates = availableVariants.filter(
      (item) => String(item[key] || '') === String(value || '')
    );

    const match =
      candidates.find((item) =>
        OPTION_FIELDS.every(
          (field) =>
            field === key ||
            !selectedOptions[field] ||
            String(item[field] || '') === String(selectedOptions[field] || '')
        )
      ) || candidates[0];

    selectVariant(match);
  };

  const chooseConfiguration = (choice) => {
    const match =
      choice.variants.find((item) =>
        OPTION_FIELDS.every(
          (field) =>
            !selectedOptions[field] ||
            String(item[field] || '') === String(selectedOptions[field] || '')
        )
      ) ||
      choice.variants.find(
        (item) =>
          !selectedOptions.color ||
          String(item.color || '') === String(selectedOptions.color)
      ) ||
      choice.variants[0];

    selectVariant(match);
  };

  const selectedStock = selectedVariant
    ? Number(selectedVariant.stock || 0)
    : Number(maxStock || 0);

  const selectedPrice = effectivePrice(
    selectedVariant,
    productPrice,
    productDiscountedPrice
  );

  useEffect(() => {
    if (!allVariants.length) return;

    const stillExists = allVariants.some(
      (item) => String(item._id) === String(selectedVariantId)
    );

    if (!stillExists) {
      const next = availableVariants[0] || allVariants[0];
      if (next) selectVariant(next);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [allVariants, availableVariants, selectedVariantId]);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    window.dispatchEvent(
      new CustomEvent('mystore:product-variant-change', {
        detail: {
          images: Array.isArray(selectedVariant?.images)
            ? selectedVariant.images.filter(Boolean)
            : [],
        },
      })
    );
  }, [selectedVariant?._id, selectedVariant?.images]);

  useEffect(() => {
    setQty((current) => Math.max(1, Math.min(current, selectedStock || 1)));
  }, [selectedStock]);

  const toggleWishlist = async () => {
    if (!isMongoId(productId)) {
      setLiked((value) => !value);
      return;
    }

    try {
      const checkResponse = await checkWishlist(productId);
      if (!checkResponse?.success) {
        throw new Error(checkResponse?.message || 'Could not check wishlist');
      }

      if (checkResponse.data?.isInWishlist) {
        const response = await removeFromWishlist(productId);
        if (!response?.success) {
          throw new Error(response?.message || 'Could not remove from wishlist');
        }
        setLiked(false);
        toast.success('Removed from wishlist');
      } else {
        const response = await addToWishlist({ productId });
        if (
          !response?.success &&
          response?.message !== 'Product is already in your wishlist'
        ) {
          throw new Error(response?.message || 'Could not add to wishlist');
        }
        setLiked(true);
        toast.success('Added to wishlist');
      }
    } catch (error) {
      if (error.response?.status === 409) {
        setLiked(true);
        toast.info('Already in your wishlist');
      } else {
        toast.error(
          error.response?.data?.message ||
            error.message ||
            'Wishlist update failed'
        );
      }
    }
  };

  const add = async () => {
    if (!isMongoId(productId)) {
      setAdded(true);
      window.setTimeout(() => setAdded(false), 1800);
      return;
    }

    if (selectedStock <= 0) return toast.error('This option is out of stock');
    if (qty > selectedStock) {
      return toast.error(`Only ${selectedStock} item(s) are available`);
    }

    setAdding(true);

    try {
      const variant = selectedVariant
        ? {
            variantId: selectedVariant._id,
            label: selectedVariant.label,
            color: selectedVariant.color,
            colorCode: selectedVariant.colorCode,
            size: selectedVariant.size,
            material: selectedVariant.material,
            unit: selectedVariant.unit,
            value: selectedVariant.value,
          }
        : {};

      const response = await addToCart({
        productId,
        quantity: qty,
        variant,
      });

      if (!response?.success) {
        throw new Error(response?.message || 'Could not add product to cart');
      }

      setAdded(true);
      toast.success('Product added to your cart');
      dispatchCartUpdated();
      window.setTimeout(() => setAdded(false), 1800);
    } catch (error) {
      toast.error(
        error.response?.data?.message ||
          error.message ||
          'Please login to add items to your cart'
      );
    } finally {
      setAdding(false);
    }
  };

  return (
    <div>
      {allVariants.length > 0 && (
        <div className="mb-6 space-y-5 rounded-2xl border border-line bg-white p-4 sm:p-5">
          
          {/* Color Options */}
          {options.color.length > 0 && (
            <div>
              <p className="mb-3 break-words text-sm font-semibold">
                Colour{' '}
                <span className="font-normal text-ink-soft">
                  · {selectedVariant?.color || selectedOptions.color}
                </span>
              </p>
              <div className="flex flex-wrap gap-3">
                {options.color.map((color) => {
                  const variant = availableVariants.find(
                    (item) => item.color === color
                  );
                  const active = selectedOptions.color === color;

                  return (
                    <button
                      key={color}
                      type="button"
                      onClick={() => chooseOption('color', color)}
                      aria-label={color}
                      aria-pressed={active}
                      title={color}
                      className={`grid h-10 w-10 shrink-0 place-items-center rounded-full border-2 ${
                        active
                          ? 'border-brand-600 ring-2 ring-brand-100 ring-offset-2'
                          : 'border-line'
                      }`}
                    >
                      <span
                        className="h-7 w-7 rounded-full border border-black/10"
                        style={{ backgroundColor: variant?.colorCode || '#e5e7eb' }}
                      />
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Size Options */}
          {options.size.length > 0 && (
            <div>
              <p className="mb-3 break-words text-sm font-semibold">
                Size{' '}
                <span className="font-normal text-ink-soft">
                  · {selectedVariant?.size || selectedOptions.size}
                </span>
              </p>
              <div className="flex flex-wrap gap-2">
                {options.size.map((size) => {
                  const inStock = availableVariants.some(
                    (item) =>
                      item.size === size &&
                      (!selectedOptions.color ||
                        !item.color ||
                        item.color === selectedOptions.color)
                  );

                  return (
                    <button
                      key={size}
                      type="button"
                      disabled={!inStock}
                      onClick={() => chooseOption('size', size)}
                      className={`min-w-11 rounded-xl border px-4 py-2.5 text-sm font-semibold transition ${
                        selectedOptions.size === size
                          ? 'border-ink bg-ink text-white'
                          : 'border-line bg-white hover:border-ink'
                      } disabled:cursor-not-allowed disabled:opacity-30`}
                    >
                      {size}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Material Select */}
          {options.material.length > 0 && (
            <label className="block text-sm font-semibold">
              Material
              <select
                value={selectedOptions.material}
                onChange={(event) => chooseOption('material', event.target.value)}
                className="mt-2 w-full rounded-xl border border-line bg-white px-3 py-3 text-sm"
              >
                <option value="">Choose material</option>
                {options.material.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </label>
          )}

          {/* Configuration Choices (e.g., Storage) */}
          {configurationChoices.length > 0 && (
            <div>
              <p className="mb-2 text-sm font-semibold">Available option</p>
              <div className="flex flex-wrap gap-2">
                {configurationChoices.map((choice) => {
                  const matchingForSelectedColor = choice.variants.some(
                    (item) =>
                      !selectedOptions.color ||
                      String(item.color || '') === String(selectedOptions.color)
                  );
                  const isSelected =
                    selectedVariant &&
                    getConfigurationKey(selectedVariant) === choice.key;

                  if (configurationChoices.length === 1) {
                    return (
                      <span
                        key={choice.key}
                        className="max-w-full truncate rounded-xl border border-ink bg-ink px-3 py-2 text-sm text-white"
                      >
                        {choice.label}
                      </span>
                    );
                  }

                  return (
                    <button
                      key={choice.key}
                      type="button"
                      disabled={!matchingForSelectedColor}
                      onClick={() => chooseConfiguration(choice)}
                      aria-pressed={Boolean(isSelected)}
                      className={`max-w-full truncate rounded-xl border px-3 py-2 text-sm transition ${
                        isSelected
                          ? 'border-ink bg-ink text-white'
                          : 'border-line hover:border-ink'
                      } disabled:cursor-not-allowed disabled:opacity-30`}
                    >
                      {choice.label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Fallback Option List */}
          {!options.color.length &&
            !options.size.length &&
            !options.material.length &&
            configurationChoices.length === 0 &&
            availableVariants.length > 1 && (
              <div>
                <p className="mb-2 text-sm font-semibold">Choose an option</p>
                <div className="flex flex-wrap gap-2">
                  {availableVariants.map((variant) => (
                    <button
                      key={variant._id}
                      type="button"
                      onClick={() => selectVariant(variant)}
                      className={`max-w-full truncate rounded-xl border px-3 py-2 text-sm ${
                        String(selectedVariantId) === String(variant._id)
                          ? 'border-ink bg-ink text-white'
                          : 'border-line hover:border-ink'
                      }`}
                    >
                      {variant.label || variant.sku || 'Option'} ·{' '}
                      {money(
                        effectivePrice(
                          variant,
                          productPrice,
                          productDiscountedPrice
                        )
                      )}
                    </button>
                  ))}
                </div>
              </div>
            )}

          {/* Price & Stock Box */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
            <div className="min-w-0">
              <p className="text-xs text-ink-mute">Price for selected option</p>
              <p className="break-words text-xl font-bold text-ink">
                {money(selectedPrice)}
              </p>
            </div>
            <p className="break-words text-xs text-ink-soft">
              {selectedStock > 0
                ? `${selectedStock} available`
                : 'Currently unavailable'}
            </p>
          </div>
        </div>
      )}

      {/* Action Buttons Row */}
      <div className="flex flex-wrap gap-3">
        
        {/* Quantity Selector */}
        <div className="flex h-14 shrink-0 items-center rounded-full border border-line bg-white">
          <button
            onClick={() => setQty((value) => Math.max(1, value - 1))}
            disabled={qty <= 1}
            aria-label="Decrease quantity"
            className="flex h-full w-12 items-center justify-center rounded-l-full hover:bg-sand disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Minus className="h-4 w-4" />
          </button>
          <span className="w-8 text-center font-semibold">{qty}</span>
          <button
            onClick={() => setQty((value) => Math.min(selectedStock, value + 1))}
            disabled={selectedStock <= 0 || qty >= selectedStock}
            aria-label="Increase quantity"
            className="flex h-full w-12 items-center justify-center rounded-r-full hover:bg-sand disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Plus className="h-4 w-4" />
          </button>
        </div>

        {/* Add to Cart Button */}
        <button
          onClick={add}
          disabled={adding || selectedStock <= 0}
          className={`${
            added ? 'bg-brand-700' : 'bg-brand-600 hover:bg-brand-700'
          } flex h-14 min-w-[200px] flex-1 items-center justify-center gap-2 rounded-full px-4 text-base font-semibold text-white shadow-sm transition active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60 sm:px-8`}
        >
          {added ? (
            <>
              <Check className="h-5 w-5 shrink-0" /> <span className="truncate">Added to cart</span>
            </>
          ) : (
            <>
              <ShoppingBag className="h-5 w-5 shrink-0" />
              <span className="truncate">{adding ? 'Adding...' : 'Add to cart'}</span>
            </>
          )}
        </button>

        {/* Wishlist Button */}
        <button
          onClick={toggleWishlist}
          aria-label={liked ? 'Remove from wishlist' : 'Add to wishlist'}
          aria-pressed={liked}
          className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full border border-line bg-white transition hover:border-ink"
        >
          <Heart
            className={`h-5 w-5 transition ${
              liked ? 'fill-accent text-accent' : ''
            }`}
          />
        </button>
      </div>
    </div>
  );
}