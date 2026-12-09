'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  Plus,
  Trash2,
  UploadCloud,
  X,
  ImagePlus,
  Palette,
  Ruler,
  Boxes,
} from 'lucide-react';
import { toast } from 'sonner';

// Clothing and footwear use colour groups with sizes.
// Electronics, grocery, furniture, etc. use independent generic options.
const clothingCategory = (name = '') =>
  /cloth|fashion|apparel|garment|t-?shirt|shirt|jeans|trouser|pants|dress|kurta|ethnic|footwear|shoe|sneaker|sandal|boot/i.test(
    String(name)
  );

const slug = (value = '') =>
  String(value)
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 22);

const makeSku = (productName, color, size) =>
  [
    slug(productName).slice(0, 18) || 'PRODUCT',
    slug(color).slice(0, 16) || 'COLOR',
    slug(size).slice(0, 8) || 'OPTION',
  ]
    .join('-')
    .slice(0, 50);

const sizesFor = (name = '') =>
  /footwear|shoe|sneaker|sandal|boot/i.test(String(name).toLowerCase())
    ? ['6', '7', '8', '9', '10', '11', '12']
    : ['XS', 'S', 'M', 'L', 'XL', 'XXL', '3XL'];

const newOption = () => ({
  label: '',
  color: '',
  colorCode: '#777777',
  size: '',
  material: '',
  unit: '',
  value: '',
  sku: '',
  price: '',
  discountedPrice: '',
  stock: 0,
  images: [],
});

function deriveGroups(groups, variants) {
  if (Array.isArray(groups) && groups.length) return groups;

  const map = new Map();
  (variants || [])
    .filter((item) => String(item.color || '').trim())
    .forEach((item) => {
      const key =
        String(item.groupKey || '').trim() ||
        `color-${slug(item.color).toLowerCase()}`;

      if (!map.has(key)) {
        map.set(key, {
          key,
          name: 'Color',
          value: String(item.color).trim(),
          colorCode: item.colorCode || '#777777',
          images: Array.isArray(item.images) ? item.images : [],
        });
      } else if (
        !(map.get(key).images || []).length &&
        Array.isArray(item.images) &&
        item.images.length
      ) {
        map.get(key).images = item.images;
      }
    });

  return [...map.values()];
}

export default function ProductVariantManager({
  categoryName = '',
  productName = '',
  variants = [],
  onVariantsChange,
  variantGroups = [],
  onVariantGroupsChange,
  uploadImages,
  uploading = false,
}) {
  const isClothing = clothingCategory(categoryName);
  const [customSizes, setCustomSizes] = useState({});
  const [uploadingKey, setUploadingKey] = useState('');

  const options = Array.isArray(variants) ? variants : [];
  const savedGroups = Array.isArray(variantGroups) ? variantGroups : [];

  // IMPORTANT: never derive colour groups for generic categories.
  // A colour field on an electronics option is just an option attribute.
  const groups = useMemo(
    () => (isClothing ? deriveGroups(savedGroups, options) : []),
    [isClothing, savedGroups, options]
  );

  // Normalise older clothing records that have colour values but no groupKey.
  // For non-clothing categories, clear stale colour groups and groupKey values.
  useEffect(() => {
    if (!isClothing) {
      if (savedGroups.length) onVariantGroupsChange?.([]);

      if (options.some((item) => String(item.groupKey || '').trim())) {
        onVariantsChange?.(
          options.map((item) => ({ ...item, groupKey: '' }))
        );
      }
      return;
    }

    if (!groups.length) return;

    const normalizedGroups = groups.map((group) => {
      const matchingVariant = options.find((item) => {
        const sameGroup =
          String(item.groupKey || '') === String(group.key);
        const sameColor =
          String(item.color || '').trim().toLowerCase() ===
          String(group.value || '').trim().toLowerCase();

        return (
          (sameGroup || sameColor) &&
          Array.isArray(item.images) &&
          item.images.length > 0
        );
      });

      return {
        ...group,
        name: group.name || 'Color',
        images:
          Array.isArray(group.images) && group.images.length
            ? group.images
            : matchingVariant?.images || [],
      };
    });

    const groupMap = new Map(
      normalizedGroups.map((group) => [String(group.key), group])
    );

    const normalizedVariants = options.map((variant) => {
      const currentKey = String(variant.groupKey || '').trim();
      let group = groupMap.get(currentKey);

      if (!group && variant.color) {
        const color = String(variant.color).trim().toLowerCase();
        group = normalizedGroups.find(
          (item) =>
            String(item.value || '').trim().toLowerCase() === color
        );
      }

      if (!group || !String(group.value || '').trim()) return variant;

      return {
        ...variant,
        groupKey: group.key,
        color: group.value,
        colorCode: group.colorCode || variant.colorCode || '#777777',
        images:
          group.images.length > 0
            ? group.images
            : variant.images || [],
      };
    });

    if (JSON.stringify(savedGroups) !== JSON.stringify(normalizedGroups)) {
      onVariantGroupsChange?.(normalizedGroups);
    }

    if (JSON.stringify(options) !== JSON.stringify(normalizedVariants)) {
      onVariantsChange?.(normalizedVariants);
    }
  }, [
    isClothing,
    groups,
    options,
    savedGroups,
    onVariantGroupsChange,
    onVariantsChange,
  ]);

  const sizeSuggestions = sizesFor(categoryName);
  const field =
    'w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100';

  const setGroups = (next) => onVariantGroupsChange?.(next);

  const updateGroup = (key, patch) => {
    const oldGroup = groups.find((group) => group.key === key);
    const updatedGroups = groups.map((group) =>
      group.key === key ? { ...group, ...patch } : group
    );

    setGroups(updatedGroups);

    const changed = updatedGroups.find((group) => group.key === key);
    if (!changed) return;

    onVariantsChange?.(
      options.map((item) => {
        const belongsToGroup =
          item.groupKey === key ||
          (!item.groupKey &&
            oldGroup?.value &&
            String(item.color || '').toLowerCase() ===
              String(oldGroup.value).toLowerCase());

        if (!belongsToGroup) return item;

        return {
          ...item,
          groupKey: key,
          color: changed.value,
          colorCode: changed.colorCode,
          images: changed.images || [],
          label: item.size
            ? `${changed.value} / ${item.size}`
            : item.label,
          sku:
            item.size &&
            item.sku === makeSku(productName, oldGroup?.value, item.size)
              ? makeSku(productName, changed.value, item.size)
              : item.sku,
        };
      })
    );
  };

  const groupRows = (group) =>
    options.filter(
      (item) =>
        item.groupKey === group.key ||
        (!item.groupKey &&
          group.value &&
          String(item.color || '').toLowerCase() ===
            String(group.value).toLowerCase())
    );

  const addGroup = () =>
    setGroups([
      ...groups,
      {
        key: `color-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        name: 'Color',
        value: '',
        colorCode: '#777777',
        images: [],
      },
    ]);

  const removeGroup = (group) => {
    setGroups(groups.filter((item) => item.key !== group.key));
    onVariantsChange?.(
      options.filter(
        (item) =>
          item.groupKey !== group.key &&
          !(
            !item.groupKey &&
            String(item.color || '').toLowerCase() ===
              String(group.value || '').toLowerCase()
          )
      )
    );
  };

  const addSize = (group, size) => {
    const normalized = String(size || '').trim();
    if (!String(group.value || '').trim()) {
      toast.error('Enter the colour name before adding sizes.');
      return;
    }
    if (!normalized) return;

    const currentRows = groupRows(group);
    if (
      currentRows.some(
        (item) =>
          String(item.size || '').toLowerCase() === normalized.toLowerCase()
      )
    ) {
      toast.error('This size is already added for this colour.');
      return;
    }

    const row = {
      ...newOption(),
      groupKey: group.key,
      color: group.value,
      colorCode: group.colorCode,
      size: normalized,
      label: `${group.value} / ${normalized}`,
      sku: makeSku(productName, group.value, normalized),
      images: group.images || [],
    };

    onVariantsChange?.([...options, row]);
  };

  const removeSize = (group, row) =>
    onVariantsChange?.(
      options.filter(
        (item) =>
          item !== row &&
          !(row._id && String(item._id) === String(row._id))
      )
    );

  const updateSize = (row, patch) =>
    onVariantsChange?.(
      options.map((item) =>
        item === row ||
        (row._id && String(item._id) === String(row._id))
          ? { ...item, ...patch }
          : item
      )
    );

  const handleGroupImages = async (group, event) => {
    const files = Array.from(event.target.files || []);
    if (!files.length) return;

    if ((group.images || []).length + files.length > 10) {
      event.target.value = '';
      toast.error('You can upload up to 10 images for each colour.');
      return;
    }

    setUploadingKey(group.key);
    try {
      const urls = await uploadImages(files);
      const nextImages = [...(group.images || []), ...urls].slice(0, 10);
      updateGroup(group.key, { images: nextImages });
    } catch (error) {
      toast.error(error?.message || 'Unable to upload colour images');
    } finally {
      setUploadingKey('');
      event.target.value = '';
    }
  };

  const handleOptionImages = async (variant, event) => {
    const files = Array.from(event.target.files || []);
    if (!files.length) return;

    if ((variant.images || []).length + files.length > 10) {
      event.target.value = '';
      toast.error('An option can have up to 10 images.');
      return;
    }

    try {
      const urls = await uploadImages(files);
      updateSize(variant, {
        images: [...(variant.images || []), ...urls].slice(0, 10),
      });
    } catch (error) {
      toast.error(error?.message || 'Unable to upload option images');
    } finally {
      event.target.value = '';
    }
  };

  if (isClothing) {
    return (
      <section className="space-y-4 rounded-2xl border border-gray-200 p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-sm font-bold text-gray-900">
              <Palette size={17} className="text-emerald-700" />
              Colour and size combinations
            </div>
            <p className="mt-1 max-w-2xl text-xs leading-5 text-gray-500">
              Create each colour once, upload photos for that colour, then
              choose its available sizes. Each colour/size combination has its
              own SKU, price and stock. Colour photos are optional.
            </p>
          </div>
          <button
            type="button"
            onClick={addGroup}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
          >
            <Plus size={15} /> Add colour
          </button>
        </div>

        {groups.length === 0 && (
          <div className="rounded-xl border border-dashed border-gray-300 p-7 text-center">
            <ImagePlus className="mx-auto text-gray-400" size={25} />
            <p className="mt-2 text-sm font-semibold text-gray-700">
              No colour groups yet
            </p>
            <p className="mt-1 text-xs text-gray-500">
              Add the colours your product is available in.
            </p>
          </div>
        )}

        {groups.map((group, groupIndex) => {
          const rows = groupRows(group);
          const checkedSizes = rows.map((row) => String(row.size));

          return (
            <div
              key={group.key}
              className="overflow-hidden rounded-2xl border border-gray-200"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 bg-gray-50 px-4 py-3">
                <div className="flex items-center gap-2">
                  <span className="grid h-7 w-7 place-items-center rounded-lg bg-white text-xs font-bold text-gray-600">
                    {groupIndex + 1}
                  </span>
                  <p className="text-sm font-bold text-gray-800">
                    Colour group
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => removeGroup(group)}
                  className="rounded-lg p-2 text-rose-600 hover:bg-rose-50"
                  title="Remove colour and its size combinations"
                >
                  <Trash2 size={15} />
                </button>
              </div>

              <div className="grid gap-4 p-4 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
                <div className="space-y-3">
                  <div className="grid grid-cols-[minmax(0,1fr)_64px] gap-2">
                    <label className="text-xs font-semibold text-gray-600">
                      Colour name
                      <input
                        value={group.value || ''}
                        onChange={(event) =>
                          updateGroup(group.key, { value: event.target.value })
                        }
                        placeholder="e.g. Black"
                        className={`${field} mt-1.5`}
                      />
                    </label>
                    <label className="text-xs font-semibold text-gray-600">
                      Swatch
                      <input
                        type="color"
                        value={group.colorCode || '#777777'}
                        onChange={(event) =>
                          updateGroup(group.key, {
                            colorCode: event.target.value,
                          })
                        }
                        className={`${field} mt-1.5 h-[38px] p-1`}
                      />
                    </label>
                  </div>

                  <div>
                    <div className="mb-2 flex items-center justify-between">
                      <p className="text-xs font-semibold text-gray-700">
                        Images for {group.value || 'this colour'}
                      </p>
                      <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-gray-200 px-2.5 py-1.5 text-[11px] font-semibold text-gray-700">
                        <UploadCloud size={13} />
                        {uploadingKey === group.key || uploading
                          ? 'Uploading…'
                          : 'Upload'}
                        <input
                          type="file"
                          multiple
                          accept="image/jpeg,image/png,image/webp,image/gif"
                          disabled={uploading || uploadingKey === group.key}
                          onChange={(event) =>
                            handleGroupImages(group, event)
                          }
                          className="hidden"
                        />
                      </label>
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      {(group.images || []).map((url, index) => (
                        <div key={`${url}-${index}`} className="relative">
                          <img
                            src={url}
                            alt={`${group.value} product view ${index + 1}`}
                            className="aspect-square w-full rounded-lg border border-gray-100 object-cover"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              updateGroup(group.key, {
                                images: group.images.filter(
                                  (_, imageIndex) => imageIndex !== index
                                ),
                              })
                            }
                            className="absolute right-1 top-1 rounded-full bg-white p-1 text-rose-600 shadow"
                            aria-label="Remove colour image"
                          >
                            <X size={12} />
                          </button>
                        </div>
                      ))}

                      {(!group.images || group.images.length === 0) && (
                        <div className="col-span-3 rounded-lg border border-dashed border-gray-200 p-4 text-center text-[11px] text-gray-400">
                          <ImagePlus className="mx-auto mb-1" size={18} />
                          No colour photos yet. Product photos will be used as
                          fallback.
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                <div className="space-y-3">
                  <div>
                    <div className="mb-2 flex items-center gap-2">
                      <Ruler size={15} className="text-gray-500" />
                      <p className="text-xs font-bold text-gray-700">
                        Available sizes
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {sizeSuggestions.map((size) => (
                        <label
                          key={size}
                          className={`cursor-pointer rounded-lg border px-3 py-2 text-xs font-semibold ${
                            checkedSizes.includes(size)
                              ? 'border-emerald-500 bg-emerald-50 text-emerald-800'
                              : 'border-gray-200 text-gray-600 hover:border-gray-400'
                          }`}
                        >
                          <input
                            type="checkbox"
                            className="sr-only"
                            checked={checkedSizes.includes(size)}
                            onChange={(event) =>
                              event.target.checked
                                ? addSize(group, size)
                                : onVariantsChange?.(
                                    options.filter(
                                      (item) =>
                                        !(
                                          (item.groupKey === group.key ||
                                            (!item.groupKey &&
                                              String(item.color || '').toLowerCase() ===
                                                String(group.value || '').toLowerCase())) &&
                                          String(item.size) === size
                                        )
                                    )
                                  )
                            }
                          />
                          {size}
                        </label>
                      ))}
                    </div>

                    <div className="mt-2 flex gap-2">
                      <input
                        value={customSizes[group.key] || ''}
                        onChange={(event) =>
                          setCustomSizes((current) => ({
                            ...current,
                            [group.key]: event.target.value,
                          }))
                        }
                        onKeyDown={(event) => {
                          if (event.key === 'Enter') {
                            event.preventDefault();
                            addSize(group, customSizes[group.key]);
                            setCustomSizes((current) => ({
                              ...current,
                              [group.key]: '',
                            }));
                          }
                        }}
                        placeholder="Custom size"
                        className={`${field} !py-2`}
                      />
                      <button
                        type="button"
                        onClick={() => {
                          addSize(group, customSizes[group.key]);
                          setCustomSizes((current) => ({
                            ...current,
                            [group.key]: '',
                          }));
                        }}
                        className="shrink-0 rounded-lg border border-gray-200 px-3 text-xs font-semibold text-gray-700"
                      >
                        Add
                      </button>
                    </div>
                  </div>

                  <div className="overflow-x-auto rounded-xl border border-gray-200">
                    <table className="w-full min-w-[610px] text-left text-xs">
                      <thead className="bg-gray-50 text-gray-500">
                        <tr>
                          <th className="px-3 py-2">Size</th>
                          <th className="px-2 py-2">SKU</th>
                          <th className="px-2 py-2">Price ₹</th>
                          <th className="px-2 py-2">Sale ₹</th>
                          <th className="px-2 py-2">Stock</th>
                          <th className="px-2 py-2"></th>
                        </tr>
                      </thead>
                      <tbody>
                        {rows.map((row) => (
                          <tr
                            key={row._id || `${group.key}-${row.size}`}
                            className="border-t border-gray-100"
                          >
                            <td className="px-3 py-2 font-bold text-gray-800">
                              {row.size || '—'}
                            </td>
                            <td className="px-2 py-2">
                              <input
                                value={row.sku || ''}
                                onChange={(event) =>
                                  updateSize(row, { sku: event.target.value })
                                }
                                className="w-28 rounded-md border border-gray-200 px-2 py-1.5"
                              />
                            </td>
                            <td className="px-2 py-2">
                              <input
                                type="number"
                                min="0.01"
                                step="0.01"
                                value={row.price ?? ''}
                                onChange={(event) =>
                                  updateSize(row, { price: event.target.value })
                                }
                                className="w-20 rounded-md border border-gray-200 px-2 py-1.5"
                                placeholder="Base"
                              />
                            </td>
                            <td className="px-2 py-2">
                              <input
                                type="number"
                                min="0"
                                step="0.01"
                                value={row.discountedPrice ?? ''}
                                onChange={(event) =>
                                  updateSize(row, {
                                    discountedPrice: event.target.value,
                                  })
                                }
                                className="w-20 rounded-md border border-gray-200 px-2 py-1.5"
                                placeholder="—"
                              />
                            </td>
                            <td className="px-2 py-2">
                              <input
                                type="number"
                                min="0"
                                step="1"
                                value={row.stock ?? 0}
                                onChange={(event) =>
                                  updateSize(row, { stock: event.target.value })
                                }
                                className="w-16 rounded-md border border-gray-200 px-2 py-1.5"
                              />
                            </td>
                            <td className="px-2 py-2">
                              <button
                                type="button"
                                onClick={() => removeSize(group, row)}
                                className="rounded-md p-1 text-rose-600 hover:bg-rose-50"
                                title="Remove size"
                              >
                                <Trash2 size={13} />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    {rows.length === 0 && (
                      <p className="p-4 text-center text-xs text-gray-400">
                        Choose one or more sizes to create sellable combinations.
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          );
        })}

        <p className="flex items-start gap-2 rounded-xl bg-emerald-50 p-3 text-xs leading-5 text-emerald-800">
          <Boxes size={15} className="mt-0.5 shrink-0" />
          Each row is a separate SKU and stock balance. Photos uploaded for a
          colour are shared by all sizes of that colour and shown when customers
          select it.
        </p>
      </section>
    );
  }

  // Generic options: no colour group is created, even when an option has a
  // colour attribute (for example, a phone with Black / 128GB).
  return (
    <section className="rounded-2xl border border-gray-200 p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-sm font-bold text-gray-900">
            <Boxes size={17} className="text-emerald-700" />
            Product variants and options
          </div>
          <p className="mt-1 text-xs leading-5 text-gray-500">
            Add one row for each sellable configuration, such as storage
            capacity, material, finish, pack size or colour. Each option can
            have its own SKU, images, price and stock.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onVariantsChange?.([...options, newOption()])}
          className="inline-flex items-center gap-1 rounded-xl bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700"
        >
          <Plus size={15} /> Add option
        </button>
      </div>

      {options.length === 0 && (
        <p className="mt-4 rounded-xl border border-dashed border-gray-200 p-6 text-center text-xs text-gray-500">
          No options added. Add options only when customers need to select a
          configuration. Simple products can use the main product stock.
        </p>
      )}

      <div className="mt-4 space-y-3">
        {options.map((variant, index) => (
          <div
            key={variant._id || index}
            className="rounded-xl bg-gray-50 p-3"
          >
            <div className="mb-3 flex items-center justify-between">
              <p className="text-xs font-bold uppercase tracking-wide text-gray-600">
                Option {index + 1}
              </p>
              <button
                type="button"
                onClick={() =>
                  onVariantsChange?.(options.filter((_, i) => i !== index))
                }
                className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50"
                aria-label={`Remove option ${index + 1}`}
              >
                <Trash2 size={14} />
              </button>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {[
                ['label', 'Option label', 'text'],
                ['color', 'Colour', 'text'],
                ['size', 'Size', 'text'],
                ['material', 'Material', 'text'],
                ['unit', 'Unit (GB, kg, pack)', 'text'],
                ['value', 'Option value', 'text'],
                ['sku', 'SKU', 'text'],
                ['price', 'Price (₹)', 'number'],
                ['discountedPrice', 'Sale price (₹)', 'number'],
                ['stock', 'Stock', 'number'],
              ].map(([key, label, type]) => (
                <label
                  key={key}
                  className="text-xs font-semibold text-gray-600"
                >
                  {label}
                  <input
                    type={type}
                    min={
                      key === 'price'
                        ? '0.01'
                        : ['discountedPrice', 'stock'].includes(key)
                          ? '0'
                          : undefined
                    }
                    step={key.includes('price') ? '0.01' : key === 'stock' ? '1' : undefined}
                    value={variant[key] ?? ''}
                    onChange={(event) =>
                      updateSize(variant, { [key]: event.target.value })
                    }
                    className={`${field} mt-1`}
                  />
                </label>
              ))}

              <label className="text-xs font-semibold text-gray-600">
                Colour swatch
                <input
                  type="color"
                  value={variant.colorCode || '#777777'}
                  onChange={(event) =>
                    updateSize(variant, { colorCode: event.target.value })
                  }
                  className={`${field} mt-1 h-10 p-1`}
                />
              </label>
            </div>

            <div className="mt-3">
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs font-semibold text-gray-700">
                <UploadCloud size={14} /> Upload option photos
                <input
                  type="file"
                  multiple
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  disabled={uploading}
                  className="hidden"
                  onChange={(event) => handleOptionImages(variant, event)}
                />
              </label>

              <div className="mt-2 flex flex-wrap gap-2">
                {(variant.images || []).map((url, imageIndex) => (
                  <div key={`${url}-${imageIndex}`} className="relative">
                    <img
                      src={url}
                      alt={`Option ${index + 1} view ${imageIndex + 1}`}
                      className="h-16 w-16 rounded-lg object-cover"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        updateSize(variant, {
                          images: variant.images.filter(
                            (_, i) => i !== imageIndex
                          ),
                        })
                      }
                      className="absolute -right-1 -top-1 rounded-full bg-white p-1 text-rose-600 shadow"
                      aria-label="Remove option photo"
                    >
                      <X size={11} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
