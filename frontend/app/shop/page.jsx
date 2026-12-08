
'use client';

import { Suspense, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  Search,
  SlidersHorizontal,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  X,
  RefreshCw,
  ShoppingBag,
  Check,
} from 'lucide-react';

import PageHeader from '@/components/ui/PageHeader';
import ProductCard from '@/components/ui/ProductCard';
import { getProducts, getCategories, getStorefrontBanners } from '@/services/api';
import TrackedBanner from '@/components/ui/TrackedBanner';

const PAGE_SIZE = 15;

function toCardProduct(product) {
  const discounted =
    product.discountedPrice !== undefined &&
    product.discountedPrice !== null &&
    Number(product.discountedPrice) < Number(product.price);

  const sizes = [
    ...new Set(
      (product.variants || [])
        .map((variant) => variant.size)
        .filter(Boolean)
    ),
  ];

  return {
    id: product._id,
    _id: product._id,
    name: product.name,
    category: product.category?.name || 'Uncategorized',
    price: Number(discounted ? product.discountedPrice : product.price) || 0,
    oldPrice: discounted ? Number(product.price) : null,
    rating: Number(product.ratingsAverage) || 0,
    reviews: Number(product.ratingsCount) || 0,
    badge: discounted ? 'Sale' : null,
    image: product.images?.[0] || '',
    images: product.images || [],
    tone: 'from-[#e9e4dc] to-[#c8c0b3]',
    icon: 'bag',
    sizes,
    stock: Number(product.stock) || 0,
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
  onSale,
  setOnSale,
  activeFilterCount,
  resetFilters,
  closeMobile,
}) {
  const update = (setter, value) => {
    setter(value);
  };

  return (
    <div className="space-y-7">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-base font-semibold text-ink">Filters</h3>
          <p className="mt-1 text-xs text-ink-mute">
            Refine your selection
          </p>
        </div>

        {activeFilterCount > 0 && (
          <button
            type="button"
            onClick={() => {
              resetFilters();
              closeMobile?.();
            }}
            className="text-xs font-semibold text-brand-700 transition hover:text-brand-900"
          >
            Clear all
          </button>
        )}
      </div>

      {/* Category */}
      <section className="border-t border-line pt-6">
        <h4 className="mb-4 text-sm font-semibold text-ink">
          Categories
        </h4>

        {categoryLoading ? (
          <p className="text-sm text-ink-mute">Loading categories...</p>
        ) : categoryError ? (
          <p className="text-sm text-red-600">{categoryError}</p>
        ) : (
          <div className="max-h-64 space-y-3 overflow-y-auto pr-2 p-2">
            <label className="flex cursor-pointer items-center justify-between gap-3 text-sm">
              <span className="flex items-center gap-3">
                <input
                  type="radio"
                  name="category"
                  checked={!selectedCategory}
                  onChange={() => update(setSelectedCategory, '')}
                  className="h-4 w-4 accent-[#24543f]"
                />
                <span className={selectedCategory ? 'text-ink-soft' : 'font-medium text-ink'}>
                  All products
                </span>
              </span>
              <span className="text-xs text-ink-mute">
                {categories.reduce(
                  (sum, item) => sum + (Number(item.productCount) || 0),
                  0
                )}
              </span>
            </label>

            {categories.map((category) => {
              const value = category.slug || category._id;
              const active = selectedCategory === value;

              return (
                <label
                  key={category._id}
                  className="flex cursor-pointer items-center justify-between gap-3 text-sm"
                >
                  <span className="flex min-w-0 items-center gap-3">
                    <input
                      type="radio"
                      name="category"
                      checked={active}
                      onChange={() => update(setSelectedCategory, value)}
                      className="h-4 w-4 shrink-0 accent-[#24543f]"
                    />
                    <span
                      className={`truncate ${
                        active ? 'font-medium text-ink' : 'text-ink-soft'
                      }`}
                    >
                      {category.name}
                    </span>
                  </span>

                  <span className="text-xs text-ink-mute">
                    {Number(category.productCount) || 0}
                  </span>
                </label>
              );
            })}
          </div>
        )}
      </section>

      {/* Price */}
      <section className="border-t border-line pt-6">
        <h4 className="mb-4 text-sm font-semibold text-ink">
          Price range
        </h4>

        <div className="grid grid-cols-2 gap-3">
          <label className="text-xs font-medium text-ink-mute">
            Minimum
            <div className="mt-2 flex items-center rounded-lg border border-line bg-white px-3 focus-within:border-brand-500">
              <span className="text-sm text-ink-mute">₹</span>
              <input
                type="number"
                min="0"
                value={minPrice}
                onChange={(e) => update(setMinPrice, e.target.value)}
                placeholder="Min"
                className="w-full min-w-0 bg-transparent py-2.5 pl-1 text-sm text-ink outline-none"
                style={{outline:'none'}}
              />
            </div>
          </label>

          <label className="text-xs font-medium text-ink-mute">
            Maximum
            <div className="mt-2 flex items-center rounded-lg border border-line bg-white px-3 focus-within:border-brand-500">
              <span className="text-sm text-ink-mute">₹</span>
              <input
                type="number"
                min="0"
                value={maxPrice}
                onChange={(e) => update(setMaxPrice, e.target.value)}
                placeholder="Max"
                className="w-full min-w-0 bg-transparent py-2.5 pl-1 text-sm text-ink outline-none"
                style={{outline:'none'}}
              />
            </div>
          </label>
        </div>

        {minPrice !== '' &&
          maxPrice !== '' &&
          Number(minPrice) > Number(maxPrice) && (
            <p className="mt-2 text-xs text-red-600">
              Minimum price cannot exceed maximum price.
            </p>
          )}
      </section>

      {/* Rating */}
      <section className="border-t border-line pt-6">
        <h4 className="mb-4 text-sm font-semibold text-ink">
          Customer rating
        </h4>

        <div className="space-y-3">
          {[
            ['', 'Any rating'],
            ['4', '4 stars & above'],
            ['3', '3 stars & above'],
          ].map(([value, label]) => (
            <label
              key={label}
              className="flex cursor-pointer items-center gap-3 text-sm text-ink-soft"
            >
              <input
                type="radio"
                name="rating"
                checked={rating === value}
                onChange={() => update(setRating, value)}
                className="h-4 w-4 accent-[#24543f]"
              />
              {label}
            </label>
          ))}
        </div>
      </section>

      {/* Sale */}
      <section className="border-t border-line pt-6">
        <label className="flex cursor-pointer items-center justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-ink">Special offers</p>
            <p className="mt-1 text-xs text-ink-mute">
              Show discounted products only
            </p>
          </div>

          <input
            type="checkbox"
            checked={onSale}
            onChange={(e) => update(setOnSale, e.target.checked)}
            className="h-4 w-4 accent-[#24543f]"
          />
        </label>
      </section>

      {closeMobile && (
        <button
          type="button"
          onClick={closeMobile}
          className="w-full rounded-full bg-ink py-3 text-sm font-semibold text-white transition hover:bg-brand-700"
        >
          Show products
        </button>
      )}
    </div>
  );
}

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
  const [onSale, setOnSale] = useState(false);
  const [sort, setSort] = useState('featured');

  const [loading, setLoading] = useState(true);
  const [categoryLoading, setCategoryLoading] = useState(true);
  const [error, setError] = useState('');
  const [categoryError, setCategoryError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [queryInitialized, setQueryInitialized] = useState(false);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(queryString);

    setSearch(params.get('q') || '');
    setSelectedCategory(params.get('category') || '');
    setSort(params.get('sort') || 'featured');
    setOnSale(params.get('onSale') === 'true');
    setMinPrice('');
    setMaxPrice('');
    setRating('');
    setPage(1);
    setQueryInitialized(true);
  }, [queryString]);

  // Lock page scrolling while the mobile filter drawer is open.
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
        if (
          err.name !== 'CanceledError' &&
          err.code !== 'ERR_CANCELED'
        ) {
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
    onSale,
    sort,
    reloadKey,
    queryInitialized,
  ]);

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
      .catch(() => {});

    return () => controller.abort();
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    const loadCategories = async () => {
      setCategoryLoading(true);
      setCategoryError('');

      try {
        const response = await getCategories({
          signal: controller.signal,
        });

        if (!response?.success) {
          throw new Error(response?.message || 'Could not load categories');
        }

        setCategories(
          (Array.isArray(response.data) ? response.data : [])
            .filter((item) => Number(item.productCount) > 0)
            .sort(
              (a, b) =>
                Number(b.productCount) - Number(a.productCount)
            )
        );
      } catch (err) {
        if (
          err.name !== 'CanceledError' &&
          err.code !== 'ERR_CANCELED'
        ) {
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

  const activeFilterCount = useMemo(
    () =>
      [
        selectedCategory,
        minPrice,
        maxPrice,
        rating,
        onSale ? 'sale' : '',
        search.trim(),
      ].filter(Boolean).length,
    [selectedCategory, minPrice, maxPrice, rating, onSale, search]
  );

  const resetFilters = () => {
    setSelectedCategory('');
    setMinPrice('');
    setMaxPrice('');
    setRating('');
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

  const selectedCategoryName =
    categories.find(
      (item) => (item.slug || item._id) === selectedCategory
    )?.name;

  const pageTitle = selectedCategory
    ? selectedCategoryName || 'Category products'
    : onSale
      ? 'Special offers'
      : sort === 'newest'
        ? 'New arrivals'
        : 'Shop all products';

  return (
    <>
      <PageHeader
        title={pageTitle}
        subtitle="Discover thoughtfully selected products for your everyday needs."
        crumbs={[{ label: 'Shop' }]}
      />

      <main className="container-x py-8 sm:py-10">
        {/* Store banners */}
        {categoryBanners.length > 0 && (
          <div className="mb-8 space-y-4">
            {categoryBanners.map((banner) => (
              <TrackedBanner
                key={banner._id}
                banner={banner}
                compact
              />
            ))}
          </div>
        )}

        {/* Category quick links */}
        {!categoryLoading && categories.length > 0 && (
          <div className="mb-8">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-ink">
                Explore categories
              </h2>
              <span className="text-xs text-ink-mute">
                {categories.length} categories
              </span>
            </div>

            <div className="flex gap-2 overflow-x-auto pb-2">
              <button
                type="button"
                onClick={() => changeFilter(setSelectedCategory, '')}
                className={`shrink-0 rounded-full border px-4 py-2 text-xs font-medium transition ${
                  !selectedCategory
                    ? 'border-ink bg-ink text-white'
                    : 'border-line bg-white text-ink-soft hover:border-ink'
                }`}
              >
                All
              </button>

              {categories.map((category) => {
                const value = category.slug || category._id;
                const active = selectedCategory === value;

                return (
                  <button
                    key={category._id}
                    type="button"
                    onClick={() =>
                      changeFilter(setSelectedCategory, value)
                    }
                    className={`shrink-0 rounded-full border px-4 py-2 text-xs font-medium transition ${
                      active
                        ? 'border-ink bg-ink text-white'
                        : 'border-line bg-white text-ink-soft hover:border-ink'
                    }`}
                  >
                    {category.name}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div className="flex items-start gap-8">
          {/* Desktop filter sidebar */}
          <aside className="sticky top-28 hidden w-60 shrink-0 self-start rounded-2xl border border-line bg-white p-5 lg:block">
            <FilterPanel
              categories={categories}
              categoryLoading={categoryLoading}
              categoryError={categoryError}
              selectedCategory={selectedCategory}
              setSelectedCategory={(value) =>
                changeFilter(setSelectedCategory, value)
              }
              minPrice={minPrice}
              setMinPrice={(value) => changeFilter(setMinPrice, value)}
              maxPrice={maxPrice}
              setMaxPrice={(value) => changeFilter(setMaxPrice, value)}
              rating={rating}
              setRating={(value) => changeFilter(setRating, value)}
              onSale={onSale}
              setOnSale={(value) => changeFilter(setOnSale, value)}
              activeFilterCount={activeFilterCount}
              resetFilters={resetFilters}
            />
          </aside>

          {/* Products section */}
          <section className="min-w-0 flex-1">
            {/* Toolbar */}
            <div className="mb-6 rounded-2xl border border-line bg-white p-4 sm:p-5">
              <div className="flex flex-col gap-4">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-semibold text-ink sm:text-xl">
                      {pageTitle}
                    </h2>
                    <p className="mt-1 text-xs text-ink-mute sm:text-sm">
                      {loading
                        ? 'Finding products...'
                        : `${total} products available`}
                      {!loading && totalPages > 1 && (
                        <span> · Page {page} of {totalPages}</span>
                      )}
                    </p>
                  </div>

                  {/* Mobile filter button */}
                  <button
                    type="button"
                    onClick={() => setMobileFiltersOpen(true)}
                    className="inline-flex shrink-0 items-center gap-2 rounded-full border border-line px-4 py-2.5 text-sm font-semibold text-ink transition hover:bg-sand lg:hidden"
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

                <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                  {/* Search */}
                  <div className="relative min-w-0 flex-1">
                    <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-mute" />

                    <input
                      value={search}
                      onChange={(e) =>
                        changeFilter(setSearch, e.target.value)
                      }
                      placeholder="Search products..."
                      className="w-full rounded-full border border-line bg-[#faf9f7] py-3 pl-10 pr-10 text-sm outline-none transition placeholder:text-ink-mute focus:border-brand-500 focus:bg-white"
                    />

                    {search && (
                      <button
                        type="button"
                        onClick={() => changeFilter(setSearch, '')}
                        aria-label="Clear search"
                        className="absolute right-3.5 top-1/2 -translate-y-1/2 text-ink-mute hover:text-ink"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    )}
                  </div>

                  {/* Sort */}
                  <div className="relative sm:w-52 sm:shrink-0">
                    <select
                      value={sort}
                      onChange={(e) =>
                        changeFilter(setSort, e.target.value)
                      }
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

                {/* Active filter summary */}
                {activeFilterCount > 0 && (
                  <div className="flex flex-wrap items-center gap-2 border-t border-line pt-3">
                    <span className="text-xs text-ink-mute">
                      Active filters:
                    </span>

                    {selectedCategoryName && (
                      <span className="rounded-full bg-sand px-3 py-1 text-xs text-ink">
                        {selectedCategoryName}
                      </span>
                    )}

                    {search.trim() && (
                      <span className="rounded-full bg-sand px-3 py-1 text-xs text-ink">
                        Search: {search}
                      </span>
                    )}

                    {(minPrice || maxPrice) && (
                      <span className="rounded-full bg-sand px-3 py-1 text-xs text-ink">
                        ₹{minPrice || '0'} – ₹{maxPrice || 'Any'}
                      </span>
                    )}

                    {rating && (
                      <span className="rounded-full bg-sand px-3 py-1 text-xs text-ink">
                        {rating}+ stars
                      </span>
                    )}

                    {onSale && (
                      <span className="rounded-full bg-sand px-3 py-1 text-xs text-ink">
                        On sale
                      </span>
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
                  className="inline-flex items-center gap-2 text-sm font-semibold text-red-700"
                >
                  <RefreshCw className="h-4 w-4" />
                  Retry
                </button>
              </div>
            )}

            {/* Product grid */}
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
                  We couldn't find products matching your selection. Try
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
                className="mt-12 flex flex-wrap items-center justify-center gap-2"
                aria-label="Product pagination"
              >
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() =>
                    setPage((current) => Math.max(1, current - 1))
                  }
                  aria-label="Previous page"
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-line transition hover:bg-sand disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>

                {Array.from({ length: totalPages }, (_, index) => index + 1)
                  .slice(
                    Math.max(0, Math.min(page - 2, totalPages - 3)),
                    Math.max(3, Math.min(page - 2, totalPages - 3)) + 3
                  )
                  .map((number) => (
                    <button
                      key={number}
                      type="button"
                      onClick={() => setPage(number)}
                      aria-current={page === number ? 'page' : undefined}
                      className={`h-10 w-10 rounded-full text-sm font-medium transition ${
                        page === number
                          ? 'bg-ink text-white'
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
                    setPage((current) =>
                      Math.min(totalPages, current + 1)
                    )
                  }
                  aria-label="Next page"
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-line transition hover:bg-sand disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </nav>
            )}
          </section>
        </div>
      </main>

      {/* Mobile filter drawer */}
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
                  Find exactly what you're looking for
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
              <FilterPanel
                categories={categories}
                categoryLoading={categoryLoading}
                categoryError={categoryError}
                selectedCategory={selectedCategory}
                setSelectedCategory={(value) =>
                  changeFilter(setSelectedCategory, value)
                }
                minPrice={minPrice}
                setMinPrice={(value) =>
                  changeFilter(setMinPrice, value)
                }
                maxPrice={maxPrice}
                setMaxPrice={(value) =>
                  changeFilter(setMaxPrice, value)
                }
                rating={rating}
                setRating={(value) => changeFilter(setRating, value)}
                onSale={onSale}
                setOnSale={(value) => changeFilter(setOnSale, value)}
                activeFilterCount={activeFilterCount}
                resetFilters={resetFilters}
                closeMobile={() => setMobileFiltersOpen(false)}
              />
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
