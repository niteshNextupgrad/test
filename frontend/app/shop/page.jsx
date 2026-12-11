'use client';

import { Suspense, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import {
  Search,
  SlidersHorizontal,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  X,
  RefreshCw,
  ShoppingBag,
  Star,
  ArrowRight,
} from 'lucide-react';

import PageHeader from '@/components/ui/PageHeader';
import ProductCard from '@/components/ui/ProductCard';
import { getProductDisplayPricing, getProductDisplayStock } from '@/lib/product-pricing';
import { getProducts, getCategories, getStorefrontBanners } from '@/services/api';
import TrackedBanner from '@/components/ui/TrackedBanner';
import { RecentProductsSection } from '@/components/product/ProductEngagement';

const PAGE_SIZE = 15;

// Helpers
function toCardProduct(product) {
  const pricing = getProductDisplayPricing(product);
  const sizes = [
    ...new Set((product.variants || []).map((variant) => variant.size).filter(Boolean)),
  ];

  return {
    id: product._id,
    _id: product._id,
    name: product.name,
    brand: product.brand || '',
    attributes: product.attributes || {},
    specifications: product.specifications || [],
    category: product.category?.name || 'Uncategorized',
    price: pricing.price,
    oldPrice: pricing.oldPrice,
    pricePrefix: pricing.pricePrefix,
    rating: Number(product.ratingsAverage) || 0,
    reviews: Number(product.ratingsCount) || 0,
    badge: pricing.oldPrice ? 'Sale' : null,
    image: product.images?.[0] || '',
    images: product.images || [],
    tone: 'from-[#e9e4dc] to-[#c8c0b3]',
    icon: 'bag',
    sizes,
    hasVariants: Array.isArray(product.variants) && product.variants.length > 0,
    stock: getProductDisplayStock(product),
    isAvailable: product.isAvailable !== false,
  };
}

function ProductSkeleton() {
  return (
    <div className="animate-pulse">
      <div className="aspect-[4/5] rounded-2xl bg-sand" />
      <div className="mt-4 h-3 w-1/3 rounded bg-sand" />
      <div className="mt-3 h-4 w-4/5 rounded bg-sand" />
      <div className="mt-3 h-3 w-1/2 rounded bg-sand" />
      <div className="mt-4 h-5 w-1/3 rounded bg-sand" />
    </div>
  );
}

function FilterChip({ label, onRemove }) {
  return (
    <button
      type="button"
      onClick={onRemove}
      className="group inline-flex items-center gap-1.5 rounded-full bg-sand px-3 py-1 text-xs font-medium text-ink transition hover:bg-line"
    >
      {label}
      <X className="h-3 w-3 text-ink-mute transition group-hover:text-ink" />
    </button>
  );
}

function FilterSection({ title, children, defaultOpen = true }) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <section className="border-t border-line py-5">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-3 text-left"
      >
        <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-ink">
          {title}
        </span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-ink-mute transition-transform duration-200 ${open ? 'rotate-180' : ''
            }`}
        />
      </button>

      {open && <div className="mt-4">{children}</div>}
    </section>
  );
}

// Filter panel
const PRICE_PRESETS = [
  { label: 'Under ₹500', min: '', max: '500' },
  { label: '₹500 – ₹1,500', min: '500', max: '1500' },
  { label: 'Over ₹1,500', min: '1500', max: '' },
];

const RATING_OPTIONS = [
  { value: '', label: 'Any rating', stars: 0 },
  { value: '4', label: '& above', stars: 4 },
  { value: '3', label: '& above', stars: 3 },
];

function FilterPanel({
  categories,
  categoryLoading,
  categoryError,
  selectedCategory,
  setSelectedCategory,
  minPrice,
  setMinPrice,
  maxPrice,
  setMaxPrice,
  rating,
  setRating,
  brand,
  setBrand,
  size,
  setSize,
  color,
  setColor,
  inStock,
  setInStock,
  onSale,
  setOnSale,
  activeFilterCount,
  resetFilters,
}) {
  const totalProducts = categories.reduce(
    (sum, item) => sum + (Number(item.productCount) || 0),
    0
  );

  const priceInvalid =
    minPrice !== '' && maxPrice !== '' && Number(minPrice) > Number(maxPrice);

  const radioCircle = (active) =>
    `flex h-4 w-4 shrink-0 items-center justify-center rounded-full border transition ${active
      ? 'border-brand-700 bg-brand-700'
      : 'border-line bg-white group-hover:border-ink-mute'
    }`;

  return (
    <div>
      {/* Panel header */}
      <div className="flex items-center justify-between gap-3 pb-4">
        <div className="flex items-center gap-2">
          <h3 className="text-base font-semibold text-ink">Filters</h3>
          {activeFilterCount > 0 && (
            <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-ink px-1.5 text-[10px] font-semibold text-white">
              {activeFilterCount}
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={resetFilters}
          disabled={activeFilterCount === 0}
          className="text-xs font-semibold text-brand-700 transition hover:text-brand-900 disabled:cursor-not-allowed disabled:opacity-40"
        >
          Clear all
        </button>
      </div>

      {/* Category */}
      <FilterSection title="Category">
        {categoryLoading ? (
          <div className="space-y-2">
            {[0, 1, 2, 3, 4].map((index) => (
              <div key={index} className="h-8 animate-pulse rounded-lg bg-sand" />
            ))}
          </div>
        ) : categoryError ? (
          <p className="text-sm text-red-600">{categoryError}</p>
        ) : (
          <div className="space-y-0.5">
            <label
              className={`group flex cursor-pointer items-center justify-between gap-3 rounded-lg px-2.5 py-2 text-sm transition ${!selectedCategory
                ? 'bg-sand font-medium text-ink'
                : 'text-ink-soft hover:bg-[#faf9f7]'
                }`}
            >
              <span className="flex min-w-0 items-center gap-2.5">
                <input
                  type="radio"
                  name="category"
                  checked={!selectedCategory}
                  onChange={() => setSelectedCategory('')}
                  className="sr-only"
                />
                <span className={radioCircle(!selectedCategory)}>
                  <span
                    className={`h-1.5 w-1.5 rounded-full bg-white transition ${!selectedCategory ? 'scale-100' : 'scale-0'
                      }`}
                  />
                </span>
                <span className="truncate">All products</span>
              </span>
              <span className="text-xs tabular-nums text-ink-mute">
                {totalProducts}
              </span>
            </label>

            {categories.map((category) => {
              const value = category.slug || category._id;
              const active = selectedCategory === value;

              return (
                <label
                  key={category._id}
                  className={`group flex cursor-pointer items-center justify-between gap-3 rounded-lg px-2.5 py-2 text-sm transition ${active
                    ? 'bg-sand font-medium text-ink'
                    : 'text-ink-soft hover:bg-[#faf9f7]'
                    }`}
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    <input
                      type="radio"
                      name="category"
                      checked={active}
                      onChange={() => setSelectedCategory(value)}
                      className="sr-only"
                    />
                    <span className={radioCircle(active)}>
                      <span
                        className={`h-1.5 w-1.5 rounded-full bg-white transition ${active ? 'scale-100' : 'scale-0'
                          }`}
                      />
                    </span>
                    <span className="truncate">{category.name}</span>
                  </span>
                  <span className="text-xs tabular-nums text-ink-mute">
                    {Number(category.productCount) || 0}
                  </span>
                </label>
              );
            })}
          </div>
        )}
      </FilterSection>

      <FilterSection title="Brand, size & colour" defaultOpen={false}>
        <div className="space-y-3">
          <label className="block text-xs font-medium text-ink-mute">Brand<input value={brand} onChange={(e) => setBrand(e.target.value)} placeholder="Search brand" className="field mt-1 w-full" /></label>
          <label className="block text-xs font-medium text-ink-mute">Size / configuration<input value={size} onChange={(e) => setSize(e.target.value)} placeholder="e.g. M, 128GB" className="field mt-1 w-full" /></label>
          <label className="block text-xs font-medium text-ink-mute">Colour<input value={color} onChange={(e) => setColor(e.target.value)} placeholder="e.g. Black, Blue" className="field mt-1 w-full" /></label>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={inStock} onChange={(e) => setInStock(e.target.checked)} /> In-stock products only</label>
        </div>
      </FilterSection>

      {/* Price */}
      <FilterSection title="Price range">
        <div className="grid grid-cols-2 gap-3">
          <label className="text-xs font-medium text-ink-mute">
            Minimum
            <div className="mt-2 flex items-center rounded-lg border border-line bg-white px-3 transition focus-within:border-brand-500 focus-within:ring-2 focus-within:ring-brand-500/15">
              <span className="text-sm text-ink-mute">₹</span>
              <input
                type="number"
                min="0"
                value={minPrice}
                onChange={(e) => setMinPrice(e.target.value)}
                placeholder="Min"
                className="w-full min-w-0 bg-transparent py-2.5 pl-1 text-sm text-ink outline-none"
                style={{ outline: "none" }}
              />
            </div>
          </label>

          <label className="text-xs font-medium text-ink-mute">
            Maximum
            <div className="mt-2 flex items-center rounded-lg border border-line bg-white px-3 transition focus-within:border-brand-500 focus-within:ring-2 focus-within:ring-brand-500/15">
              <span className="text-sm text-ink-mute">₹</span>
              <input
                type="number"
                min="0"
                value={maxPrice}
                onChange={(e) => setMaxPrice(e.target.value)}
                placeholder="Max"
                className="w-full min-w-0 bg-transparent py-2.5 pl-1 text-sm text-ink outline-none"
                style={{ outline: "none" }}
              />
            </div>
          </label>
        </div>

        {priceInvalid && (
          <p className="mt-2 text-xs text-red-600">
            Minimum price cannot exceed maximum price.
          </p>
        )}

        <div className="mt-3 flex flex-wrap gap-2">
          {PRICE_PRESETS.map((preset) => {
            const active = minPrice === preset.min && maxPrice === preset.max;

            return (
              <button
                key={preset.label}
                type="button"
                onClick={() => {
                  setMinPrice(preset.min);
                  setMaxPrice(preset.max);
                }}
                className={`rounded-full border px-3 py-1.5 text-[11px] font-medium transition ${active
                  ? 'border-ink bg-ink text-white'
                  : 'border-line bg-white text-ink-soft hover:border-ink hover:text-ink'
                  }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>
      </FilterSection>

      {/* Rating */}
      <FilterSection title="Customer rating">
        <div className="space-y-0.5">
          {RATING_OPTIONS.map((option) => {
            const active = rating === option.value;

            return (
              <label
                key={option.label + option.value}
                className={`group flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm transition ${active
                  ? 'bg-sand font-medium text-ink'
                  : 'text-ink-soft hover:bg-[#faf9f7]'
                  }`}
              >
                <input
                  type="radio"
                  name="rating"
                  checked={active}
                  onChange={() => setRating(option.value)}
                  className="sr-only"
                />
                <span className={radioCircle(active)}>
                  <span
                    className={`h-1.5 w-1.5 rounded-full bg-white transition ${active ? 'scale-100' : 'scale-0'
                      }`}
                  />
                </span>

                <span className="flex items-center gap-1.5">
                  {option.stars > 0 && (
                    <span className="flex items-center">
                      {Array.from({ length: option.stars }).map((_, index) => (
                        <Star
                          key={index}
                          className="h-3.5 w-3.5 fill-[#d6b98d] text-[#d6b98d]"
                        />
                      ))}
                    </span>
                  )}
                  <span>
                    {option.stars > 0 ? `${option.label}` : option.label}
                  </span>
                </span>
              </label>
            );
          })}
        </div>
      </FilterSection>

      {/* Sale */}
      <FilterSection title="Special offers">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-sm font-medium text-ink">On sale only</p>
            <p className="mt-0.5 text-xs text-ink-mute">
              Show discounted products only
            </p>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={onSale}
            aria-label="Toggle on-sale products only"
            onClick={() => setOnSale(!onSale)}
            className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${onSale ? 'bg-brand-700' : 'bg-line'
              }`}
          >
            <span
              className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all duration-200 ${onSale ? 'left-[22px]' : 'left-0.5'
                }`}
            />
          </button>
        </div>
      </FilterSection>
    </div>
  );
}

// Shop content
function ShopContent() {
  const searchParams = useSearchParams();
  const queryString = searchParams.toString();

  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [categoryBanners, setCategoryBanners] = useState([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(1);

  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [rating, setRating] = useState('');
  const [brand, setBrand] = useState('');
  const [size, setSize] = useState('');
  const [color, setColor] = useState('');
  const [inStock, setInStock] = useState(false);
  const [onSale, setOnSale] = useState(false);
  const [sort, setSort] = useState('featured');

  const [loading, setLoading] = useState(true);
  const [categoryLoading, setCategoryLoading] = useState(true);
  const [error, setError] = useState('');
  const [categoryError, setCategoryError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [queryInitialized, setQueryInitialized] = useState(false);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  /* --- sync from URL --- */
  useEffect(() => {
    const params = new URLSearchParams(queryString);

    setSearch(params.get('q') || '');
    setSelectedCategory(params.get('category') || '');
    setSort(params.get('sort') || 'featured');
    setOnSale(params.get('onSale') === 'true');
    setMinPrice('');
    setMaxPrice('');
    setRating('');
    setBrand(params.get('brand') || '');
    setSize(params.get('size') || '');
    setColor(params.get('color') || '');
    setInStock(params.get('inStock') === 'true');
    setPage(1);
    setQueryInitialized(true);
  }, [queryString]);

  /* --- lock body scroll in mobile drawer --- */
  useEffect(() => {
    if (!mobileFiltersOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleEscape = (event) => {
      if (event.key === 'Escape') setMobileFiltersOpen(false);
    };

    document.addEventListener('keydown', handleEscape);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', handleEscape);
    };
  }, [mobileFiltersOpen]);

  /* --- load products --- */
  useEffect(() => {
    if (!queryInitialized) return;

    if (
      minPrice !== '' &&
      maxPrice !== '' &&
      Number(minPrice) > Number(maxPrice)
    ) {
      setProducts([]);
      setTotal(0);
      setTotalPages(1);
      setError('');
      setLoading(false);
      return;
    }

    const controller = new AbortController();

    const timer = setTimeout(async () => {
      setLoading(true);
      setError('');

      try {
        const response = await getProducts(
          {
            page,
            limit: PAGE_SIZE,
            search: search.trim() || undefined,
            category: selectedCategory || undefined,
            minPrice: minPrice !== '' ? minPrice : undefined,
            maxPrice: maxPrice !== '' ? maxPrice : undefined,
            rating: rating || undefined,
            brand: brand.trim() || undefined,
            size: size.trim() || undefined,
            color: color.trim() || undefined,
            inStock: inStock ? 'true' : undefined,
            onSale: onSale ? 'true' : undefined,
            sort,
          },
          { signal: controller.signal }
        );

        if (!response?.success) {
          throw new Error(response?.message || 'Could not load products');
        }

        const data = response.data || {};
        const items = Array.isArray(data.products)
          ? data.products
          : Array.isArray(data)
            ? data
            : [];

        setProducts(items.map(toCardProduct));
        setTotal(Number(data.total) || 0);
        setTotalPages(Math.max(1, Number(data.totalPages) || 1));
      } catch (err) {
        if (err.name !== 'CanceledError' && err.code !== 'ERR_CANCELED') {
          setError(
            err.response?.data?.message ||
            err.message ||
            'Unable to load products. Please try again.'
          );
          setProducts([]);
          setTotal(0);
          setTotalPages(1);
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, search.trim() ? 300 : 0);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [
    page,
    search,
    selectedCategory,
    minPrice,
    maxPrice,
    rating,
    brand,
    size,
    color,
    inStock,
    onSale,
    sort,
    reloadKey,
    queryInitialized,
  ]);

  /* --- load banners --- */
  useEffect(() => {
    const controller = new AbortController();

    getStorefrontBanners({ signal: controller.signal })
      .then((response) => {
        if (response?.success) {
          setCategoryBanners(
            (Array.isArray(response.data) ? response.data : []).filter(
              (banner) => banner.placement === 'Category Banner'
            )
          );
        }
      })
      .catch(() => { });

    return () => controller.abort();
  }, []);

  /* --- load categories --- */
  useEffect(() => {
    const controller = new AbortController();

    const loadCategories = async () => {
      setCategoryLoading(true);
      setCategoryError('');

      try {
        const response = await getCategories({ signal: controller.signal });

        if (!response?.success) {
          throw new Error(response?.message || 'Could not load categories');
        }

        setCategories(
          (Array.isArray(response.data) ? response.data : [])
            .filter((item) => Number(item.productCount) > 0)
            .sort((a, b) => Number(b.productCount) - Number(a.productCount))
        );
      } catch (err) {
        if (err.name !== 'CanceledError' && err.code !== 'ERR_CANCELED') {
          setCategoryError(
            err.response?.data?.message ||
            err.message ||
            'Categories could not be loaded'
          );
        }
      } finally {
        if (!controller.signal.aborted) setCategoryLoading(false);
      }
    };

    loadCategories();

    return () => controller.abort();
  }, []);

  /* --- derived --- */
  const activeFilterCount = useMemo(
    () =>
      [
        selectedCategory,
        minPrice,
        maxPrice,
        rating,
        brand.trim(),
        size.trim(),
        color.trim(),
        inStock ? 'stock' : '',
        onSale ? 'sale' : '',
        search.trim(),
      ].filter(Boolean).length,
    [selectedCategory, minPrice, maxPrice, rating, brand, size, color, inStock, onSale, search]
  );

  const pageNumbers = useMemo(() => {
    const windowSize = 5;
    if (totalPages <= windowSize) {
      return Array.from({ length: totalPages }, (_, index) => index + 1);
    }
    const start = Math.max(
      1,
      Math.min(page - Math.floor(windowSize / 2), totalPages - windowSize + 1)
    );
    return Array.from({ length: windowSize }, (_, index) => start + index);
  }, [page, totalPages]);

  const selectedCategoryName = categories.find(
    (item) => (item.slug || item._id) === selectedCategory
  )?.name;

  const pageTitle = selectedCategory
    ? selectedCategoryName || 'Category products'
    : onSale
      ? 'Special offers'
      : sort === 'newest'
        ? 'New arrivals'
        : 'Shop all products';

  /* --- handlers --- */
  const resetFilters = () => {
    setSelectedCategory('');
    setMinPrice('');
    setMaxPrice('');
    setRating('');
    setBrand(''); setSize(''); setColor(''); setInStock(false);
    setOnSale(false);
    setSearch('');
    setSort('featured');
    setPage(1);
    window.history.replaceState({}, '', '/shop');
  };

  const changeFilter = (setter, value) => {
    setter(value);
    setPage(1);
  };

  const filterProps = {
    categories,
    categoryLoading,
    categoryError,
    selectedCategory,
    setSelectedCategory: (value) => changeFilter(setSelectedCategory, value),
    minPrice,
    setMinPrice: (value) => changeFilter(setMinPrice, value),
    maxPrice,
    setMaxPrice: (value) => changeFilter(setMaxPrice, value),
    rating,
    setRating: (value) => changeFilter(setRating, value),
    brand, setBrand: (value) => changeFilter(setBrand, value),
    size, setSize: (value) => changeFilter(setSize, value),
    color, setColor: (value) => changeFilter(setColor, value),
    inStock, setInStock: (value) => changeFilter(setInStock, value),
    onSale,
    setOnSale: (value) => changeFilter(setOnSale, value),
    activeFilterCount,
    resetFilters,
  };

  return (
    <>
      <PageHeader
        title={pageTitle}
        subtitle="Discover thoughtfully selected products for your everyday needs."
        crumbs={[{ label: 'Shop' }]}
      />

      <main className="container-x py-8 sm:py-10">
        {/* ---------------- Editorial hero ---------------- */}
        <section className="relative mb-8 overflow-hidden rounded-[2rem] bg-[#193d31] text-white">
          <div className="pointer-events-none absolute -right-24 -top-28 h-80 w-80 rounded-full bg-[#d6b98d]/20 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-32 left-1/4 h-72 w-72 rounded-full bg-white/10 blur-3xl" />

          <div className="relative grid items-center gap-10 p-6 sm:p-8 md:grid-cols-[1.15fr_0.85fr] md:p-10 lg:p-12">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full border border-white/20 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.22em] text-[#e2cba7]">
                The MyStore edit
              </span>

              <h2 className="mt-5 max-w-lg text-3xl font-semibold leading-[1.1] tracking-tight sm:text-4xl lg:text-5xl">
                Good finds for everyday living.
              </h2>

              <p className="mt-4 max-w-md text-sm leading-6 text-white/70 sm:text-base">
                Explore useful essentials across categories, compare available
                options and choose what works for you.
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <a
                  href="#shop-products"
                  className="inline-flex items-center gap-2 rounded-full bg-[#f3f4ef] px-5 py-3 text-sm font-semibold text-[#193d31] transition hover:bg-[#f2e9dc]"
                >
                  Explore the collection
                  <ArrowRight className="h-4 w-4" />
                </a>


                <span className="inline-flex items-center gap-2 rounded-full border border-white/20 px-5 py-3 text-sm font-medium text-white/80">
                  <ShoppingBag className="h-4 w-4" />
                  {loading
                    ? 'Loading products'
                    : total > 0
                      ? `${total} products`
                      : 'Fresh picks weekly'}
                </span>
              </div>
            </div>

            {/* Category collage */}
            <div className="hidden flex-col items-center md:flex">
              <div className="flex items-end justify-center gap-3">
                <div className="h-56 w-40 -rotate-3 overflow-hidden rounded-2xl border-2 border-white/20 shadow-2xl lg:h-64 lg:w-44">
                  {categories[0]?.image ? (
                    <img
                      src={categories[0].image}
                      alt={categories[0].name || 'Featured category'}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center bg-white/10">
                      <ShoppingBag className="h-8 w-8 text-white/50" />
                    </div>
                  )}
                </div>

                <div className="h-44 w-36 rotate-3 overflow-hidden rounded-2xl border-2 border-white/20 bg-[#d6b98d] shadow-2xl lg:h-52 lg:w-40">
                  {categories[1]?.image ? (
                    <img
                      src={categories[1].image}
                      alt={categories[1].name || 'Another category'}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center">
                      <ShoppingBag className="h-8 w-8 text-[#193d31]/50" />
                    </div>
                  )}
                </div>
              </div>

              <div className="mt-6 inline-flex items-center gap-3 rounded-xl border border-white/15 bg-white/10 px-4 py-2.5 backdrop-blur">
                <span className="text-xs text-white/70">Explore</span>
                <span className="h-3 w-px bg-white/20" />
                <span className="text-sm font-semibold">
                  {categories.length || 'All'} categories
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* ---------------- Store banners ---------------- */}
        {categoryBanners.length > 0 && (
          <div className="mb-8 space-y-4">
            {categoryBanners.map((banner) => (
              <TrackedBanner key={banner._id} banner={banner} compact />
            ))}
          </div>
        )}

        <div className="flex items-start gap-8">
          {/* ---------------- Desktop sidebar ---------------- */}
          {/* Fixed height (h-[calc(100vh-7rem)]) so it scrolls independently of the page */}
          <aside className="sticky top-24 hidden h-[calc(100vh-7rem)] w-64 shrink-0 overflow-y-auto overscroll-contain rounded-2xl border border-line bg-white p-5 lg:block [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-line hover:[&::-webkit-scrollbar-thumb]:bg-ink-mute">
            <FilterPanel {...filterProps} />
          </aside>

          {/* ---------------- Products ---------------- */}
          <section id="shop-products" className="min-w-0 flex-1 scroll-mt-28">
            {/* Toolbar */}
            <div className="mb-6 rounded-2xl border border-line bg-white p-4 sm:p-5">
              <div className="flex flex-col gap-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="truncate text-lg font-semibold text-ink sm:text-xl">
                      {pageTitle}
                    </h2>
                    <p className="mt-1 text-xs text-ink-mute sm:text-sm">
                      {loading ? (
                        'Finding products…'
                      ) : (
                        <>
                          <span className="font-medium text-ink">{total}</span>{' '}
                          products available
                        </>
                      )}
                      {!loading && totalPages > 1 && (
                        <span>
                          {' '}
                          · Page {page} of {totalPages}
                        </span>
                      )}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                  <Link href="/compare" className="inline-flex items-center rounded-full border border-line px-3 py-2.5 text-xs font-semibold text-ink-soft transition hover:border-brand-500 hover:text-brand-700">Compare</Link>
                  {/* Mobile filter trigger */}
                  <button
                    type="button"
                    onClick={() => setMobileFiltersOpen(true)}
                    className="inline-flex shrink-0 items-center gap-2 rounded-full border border-line bg-white px-4 py-2.5 text-sm font-semibold text-ink transition hover:bg-sand lg:hidden"
                  >
                    <SlidersHorizontal className="h-4 w-4" />
                    Filters
                    {activeFilterCount > 0 && (
                      <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-ink px-1.5 text-[10px] text-white">
                        {activeFilterCount}
                      </span>
                    )}
                  </button>
                  </div>
                </div>

                {/* Search + sort */}
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                  <div className="relative min-w-0 flex-1">
                    <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-mute" />

                    <input
                      value={search}
                      onChange={(e) => changeFilter(setSearch, e.target.value)}
                      placeholder="Search products…"
                      className="w-full rounded-full border border-line bg-[#faf9f7] py-3 pl-10 pr-10 text-sm outline-none transition placeholder:text-ink-mute focus:border-brand-500 focus:bg-white"
                    />

                    {search && (
                      <button
                        type="button"
                        onClick={() => changeFilter(setSearch, '')}
                        aria-label="Clear search"
                        className="absolute right-3.5 top-1/2 flex h-5 w-5 -translate-y-1/2 items-center justify-center rounded-full bg-line text-ink transition hover:bg-ink hover:text-white"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    )}
                  </div>

                  <div className="relative sm:w-52 sm:shrink-0">
                    <select
                      value={sort}
                      onChange={(e) => changeFilter(setSort, e.target.value)}
                      className="w-full cursor-pointer appearance-none rounded-full border border-line bg-[#faf9f7] py-3 pl-4 pr-10 text-sm font-medium text-ink outline-none transition focus:border-brand-500 focus:bg-white"
                    >
                      <option value="featured">Featured</option>
                      <option value="newest">Newest arrivals</option>
                      <option value="price_asc">Price: Low to High</option>
                      <option value="price_desc">Price: High to Low</option>
                      <option value="rating">Top rated</option>
                    </select>

                    <ChevronDown className="pointer-events-none absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-mute" />
                  </div>
                </div>

                {/* Active filter chips */}
                {activeFilterCount > 0 && (
                  <div className="flex flex-wrap items-center gap-2 border-t border-line pt-3">
                    <span className="text-xs text-ink-mute">
                      Active filters:
                    </span>

                    {selectedCategoryName && (
                      <FilterChip
                        label={selectedCategoryName}
                        onRemove={() => changeFilter(setSelectedCategory, '')}
                      />
                    )}

                    {search.trim() && (
                      <FilterChip
                        label={`Search: ${search}`}
                        onRemove={() => changeFilter(setSearch, '')}
                      />
                    )}

                    {(minPrice || maxPrice) && (
                      <FilterChip
                        label={`₹${minPrice || '0'} – ₹${maxPrice || 'Any'}`}
                        onRemove={() => {
                          setMinPrice('');
                          setMaxPrice('');
                          setPage(1);
                        }}
                      />
                    )}

                    {rating && (
                      <FilterChip
                        label={`${rating}+ stars`}
                        onRemove={() => changeFilter(setRating, '')}
                      />
                    )}

                    {onSale && (
                      <FilterChip
                        label="On sale"
                        onRemove={() => changeFilter(setOnSale, false)}
                      />
                    )}

                    <button
                      type="button"
                      onClick={resetFilters}
                      className="ml-auto text-xs font-semibold text-brand-700 hover:underline"
                    >
                      Clear all
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Error */}
            {error && (
              <div className="mb-6 flex flex-col items-start justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4 sm:flex-row sm:items-center">
                <p className="text-sm text-red-700">{error}</p>
                <button
                  type="button"
                  onClick={() => setReloadKey((value) => value + 1)}
                  className="inline-flex items-center gap-2 text-sm font-semibold text-red-700 transition hover:text-red-800"
                >
                  <RefreshCw className="h-4 w-4" />
                  Retry
                </button>
              </div>
            )}

            {/* Grid */}
            {loading ? (
              <div className="grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-5 sm:gap-y-10 xl:grid-cols-3">
                {Array.from({ length: PAGE_SIZE }).map((_, index) => (
                  <ProductSkeleton key={index} />
                ))}
              </div>
            ) : products.length > 0 ? (
              <div className="grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-5 sm:gap-y-10 xl:grid-cols-3">
                {products.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
            ) : !error ? (
              <div className="rounded-2xl border border-dashed border-line bg-white px-5 py-16 text-center sm:px-8">
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-sand">
                  <ShoppingBag className="h-7 w-7 text-ink-mute" />
                </div>

                <h3 className="mt-5 text-lg font-semibold text-ink">
                  No products found
                </h3>

                <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-ink-soft">
                  We couldn&apos;t find products matching your selection. Try
                  adjusting your filters or searching for something else.
                </p>

                <button
                  type="button"
                  onClick={resetFilters}
                  className="mt-6 rounded-full bg-ink px-6 py-3 text-sm font-semibold text-white transition hover:bg-brand-700"
                >
                  Clear all filters
                </button>
              </div>
            ) : null}

            {/* Pagination */}
            {!loading && totalPages > 1 && (
              <nav
                className="mt-8 flex flex-wrap items-center justify-center gap-1.5 sm:mt-12 sm:gap-2"
                aria-label="Product pagination"
              >
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((current) => Math.max(1, current - 1))}
                  aria-label="Previous page"
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-line text-sm transition hover:bg-sand disabled:cursor-not-allowed disabled:opacity-40 sm:h-10 sm:w-10"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>

                {pageNumbers.map((number) => (
                  <button
                    key={number}
                    type="button"
                    onClick={() => setPage(number)}
                    aria-current={page === number ? 'page' : undefined}
                    className={`h-8 w-8 rounded-full text-xs font-medium transition sm:h-10 sm:w-10 sm:text-sm ${page === number
                      ? 'bg-ink text-paper'
                      : 'text-ink hover:bg-sand'
                      }`}
                  >
                    {number}
                  </button>
                ))}

                <button
                  type="button"
                  disabled={page >= totalPages}
                  onClick={() =>
                    setPage((current) => Math.min(totalPages, current + 1))
                  }
                  aria-label="Next page"
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-line text-sm transition hover:bg-sand disabled:cursor-not-allowed disabled:opacity-40 sm:h-10 sm:w-10"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </nav>
            )}
          </section>
        </div>
      </main>
      <RecentProductsSection />

      {/* ---------------- Mobile filter drawer ---------------- */}
      {mobileFiltersOpen && (
        <div className="fixed inset-0 z-[100] lg:hidden">
          <button
            type="button"
            aria-label="Close filters"
            onClick={() => setMobileFiltersOpen(false)}
            className="absolute inset-0 bg-black/40 backdrop-blur-[2px]"
          />

          <div className="absolute inset-y-0 right-0 flex w-full max-w-sm flex-col bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-line px-5 py-4">
              <div>
                <h2 className="text-lg font-semibold text-ink">
                  Filter products
                </h2>
                <p className="mt-1 text-xs text-ink-mute">
                  Find exactly what you&apos;re looking for
                </p>
              </div>

              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                aria-label="Close filter panel"
                className="flex h-9 w-9 items-center justify-center rounded-full bg-sand text-ink transition hover:bg-line"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-6">
              <FilterPanel {...filterProps} />
            </div>

            <div className="border-t border-line bg-white px-5 py-4">
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                className="w-full rounded-full bg-ink py-3.5 text-sm font-semibold text-white transition hover:bg-brand-700"
              >
                {loading ? 'Show products' : `Show ${total} products`}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default function ShopPage() {
  return (
    <Suspense
      fallback={
        <div className="container-x py-16 text-sm text-ink-soft">
          Loading shop...
        </div>
      }
    >
      <ShopContent />
    </Suspense>
  );
}