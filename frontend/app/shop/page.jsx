'use client';

import { Suspense, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Search, SlidersHorizontal, ChevronDown, ChevronLeft, ChevronRight, X, RefreshCw } from 'lucide-react';
import PageHeader from '@/components/ui/PageHeader';
import ProductCard from '@/components/ui/ProductCard';
import { getProducts, getCategories } from '@/services/api';

const PAGE_SIZE = 12;

function toCardProduct(product) {
  const categoryName = product.category?.name || 'Uncategorized';
  const discounted = product.discountedPrice !== undefined && product.discountedPrice !== null && Number(product.discountedPrice) < Number(product.price);
  const sizes = [...new Set((product.variants || []).map((variant) => variant.size).filter(Boolean))];
  return {
    id: product._id,
    _id: product._id,
    name: product.name,
    category: categoryName,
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

function ShopContent() {
  const searchParams = useSearchParams();
  const queryString = searchParams.toString();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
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

  useEffect(() => {
    const params = new URLSearchParams(queryString);
    setSearch(params.get('q') || '');
    setSelectedCategory(params.get('category') || '');
    setSort(params.get('sort') || 'featured');
    setOnSale(params.get('onSale') === 'true');
    setMinPrice(''); setMaxPrice(''); setRating(''); setPage(1);
    setQueryInitialized(true);
  }, [queryString]);

  useEffect(() => {
    if (!queryInitialized) return;
    if (minPrice !== '' && maxPrice !== '' && Number(minPrice) > Number(maxPrice)) {
      setProducts([]); setTotal(0); setTotalPages(1); setError(''); setLoading(false); return;
    }
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      setError('');
      try {
        const response = await getProducts({
          page,
          limit: PAGE_SIZE,
          search: search.trim() || undefined,
          category: selectedCategory || undefined,
          minPrice: minPrice !== '' ? minPrice : undefined,
          maxPrice: maxPrice !== '' ? maxPrice : undefined,
          rating: rating || undefined,
          onSale: onSale ? 'true' : undefined,
          sort,
        }, { signal: controller.signal });

        if (!response?.success) throw new Error(response?.message || 'Could not load products');
        const data = response.data || {};
        const items = Array.isArray(data.products) ? data.products : Array.isArray(data) ? data : [];
        setProducts(items.map(toCardProduct));
        setTotal(Number(data.total) || 0);
        setTotalPages(Math.max(1, Number(data.totalPages) || 1));
      } catch (err) {
        if (err.name !== 'CanceledError' && err.code !== 'ERR_CANCELED') {
          setError(err.response?.data?.message || err.message || 'Unable to load products. Please try again.');
          setProducts([]);
          setTotal(0);
          setTotalPages(1);
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, search ? 300 : 0);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [page, search, selectedCategory, minPrice, maxPrice, rating, onSale, sort, reloadKey, queryInitialized]);

  useEffect(() => {
    const controller = new AbortController();
    const loadCategories = async () => {
      setCategoryLoading(true);
      setCategoryError('');
      try {
        const response = await getCategories({ signal: controller.signal });
        if (!response?.success) throw new Error(response?.message || 'Could not load categories');
        setCategories((Array.isArray(response.data) ? response.data : []).filter((item) => Number(item.productCount) > 0).sort((a, b) => Number(b.productCount) - Number(a.productCount)));
      } catch (err) {
        if (err.name !== 'CanceledError' && err.code !== 'ERR_CANCELED') {
          setCategoryError(err.response?.data?.message || err.message || 'Categories could not be loaded');
        }
      } finally {
        if (!controller.signal.aborted) setCategoryLoading(false);
      }
    };
    loadCategories();
    return () => controller.abort();
  }, []);

  const activeFilterCount = useMemo(() => [selectedCategory, minPrice, maxPrice, rating, onSale ? 'sale' : '', search.trim()].filter(Boolean).length, [selectedCategory, minPrice, maxPrice, rating, onSale, search]);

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

  return (
    <>
      <PageHeader title={selectedCategory ? (categories.find((item) => (item.slug || item._id) === selectedCategory)?.name || 'Category products') : onSale ? 'Sale' : sort === 'newest' ? 'New arrivals' : 'All products'} subtitle="Everything you need, curated for quality and built to last." crumbs={[{ label: 'Shop' }]} />

      <div className="container-x py-10">
        <div className="flex flex-col gap-10 lg:flex-row">
          <aside className="w-full flex-shrink-0 lg:w-64">
            <div className="mb-6 flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wider"><SlidersHorizontal className="h-4 w-4" /> Filters {activeFilterCount > 0 && <span className="rounded-full bg-brand-50 px-2 py-0.5 text-xs text-brand-700">{activeFilterCount}</span>}</div>
              {activeFilterCount > 0 && <button onClick={resetFilters} className="text-xs font-semibold text-brand-700 hover:underline">Clear all</button>}
            </div>

            <div className="space-y-8">
              <section>
                <h4 className="mb-4 text-sm font-semibold">Category</h4>
                {categoryLoading ? <p className="text-sm text-ink-mute">Loading categories...</p> : categoryError ? <p className="text-xs text-red-600">{categoryError}</p> : (
                  <ul className="space-y-3 text-sm">
                    <li>
                      <label className="flex cursor-pointer items-center justify-between gap-3 text-ink-soft hover:text-ink">
                        <span className="flex items-center gap-3"><input type="radio" name="category" checked={!selectedCategory} onChange={() => changeFilter(setSelectedCategory, '')} className="h-4 w-4 accent-[#24543f]" />All products</span>
                        <span className="text-xs text-ink-mute">{categories.reduce((sum, item) => sum + (Number(item.productCount) || 0), 0)}</span>
                      </label>
                    </li>
                    {categories.map((category) => (
                      <li key={category._id}>
                        <label className="flex cursor-pointer items-center justify-between gap-3 text-ink-soft hover:text-ink">
                          <span className="flex min-w-0 items-center gap-3"><input type="radio" name="category" checked={selectedCategory === (category.slug || category._id)} onChange={() => changeFilter(setSelectedCategory, category.slug || category._id)} className="h-4 w-4 accent-[#24543f]" /><span className="truncate">{category.name}</span></span>
                          <span className="text-xs text-ink-mute">{Number(category.productCount) || 0}</span>
                        </label>
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              <section className="border-t border-line pt-8">
                <h4 className="mb-4 text-sm font-semibold">Price range</h4>
                <div className="grid grid-cols-2 gap-2">
                  <label className="text-xs text-ink-mute">Minimum
                    <input type="number" min="0" value={minPrice} onChange={(e) => changeFilter(setMinPrice, e.target.value)} placeholder="₹ Min" className="mt-1 w-full rounded-lg border border-line px-3 py-2 text-sm text-ink outline-none focus:border-brand-500" />
                  </label>
                  <label className="text-xs text-ink-mute">Maximum
                    <input type="number" min="0" value={maxPrice} onChange={(e) => changeFilter(setMaxPrice, e.target.value)} placeholder="₹ Max" className="mt-1 w-full rounded-lg border border-line px-3 py-2 text-sm text-ink outline-none focus:border-brand-500" />
                  </label>
                </div>
                {minPrice !== '' && maxPrice !== '' && Number(minPrice) > Number(maxPrice) && <p className="mt-2 text-xs text-red-600">Minimum price cannot exceed maximum price.</p>}
              </section>

              <section className="border-t border-line pt-8">
                <h4 className="mb-4 text-sm font-semibold">Rating</h4>
                <ul className="space-y-3 text-sm text-ink-soft">
                  {[['', 'Any rating'], ['4', '4 stars & up'], ['3', '3 stars & up']].map(([value, label]) => (
                    <li key={label}><label className="flex cursor-pointer items-center gap-3 hover:text-ink"><input type="radio" name="rating" checked={rating === value} onChange={() => changeFilter(setRating, value)} className="h-4 w-4 accent-[#24543f]" />{label}</label></li>
                  ))}
                </ul>
              </section>

              <section className="border-t border-line pt-8">
                <label className="flex cursor-pointer items-center justify-between text-sm font-semibold">On sale only<input type="checkbox" checked={onSale} onChange={(e) => changeFilter(setOnSale, e.target.checked)} className="h-4 w-4 accent-[#24543f]" /></label>
              </section>
            </div>
          </aside>

          <div className="min-w-0 flex-grow">
            <div className="mb-6 flex flex-col gap-4 border-b border-line pb-5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-sm text-ink-soft">Showing <strong className="text-ink">{loading ? '...' : total}</strong> products</p>
                <p className="mt-1 text-xs text-ink-mute">{total > 0 ? `Page ${page} of ${totalPages}` : 'Browse our collection'}</p>
              </div>
              <div className="flex flex-col gap-3 sm:flex-row">
                <div className="relative min-w-0 sm:w-64">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-mute" />
                  <input value={search} onChange={(e) => changeFilter(setSearch, e.target.value)} placeholder="Search products or brands" className="w-full rounded-full border border-line bg-white py-2.5 pl-9 pr-9 text-sm outline-none focus:border-brand-500" />
                  {search && <button onClick={() => changeFilter(setSearch, '')} aria-label="Clear search" className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-mute"><X className="h-4 w-4" /></button>}
                </div>
                <div className="relative">
                  <select value={sort} onChange={(e) => changeFilter(setSort, e.target.value)} className="w-full cursor-pointer appearance-none rounded-full border border-line bg-white py-2.5 pl-4 pr-10 text-sm font-medium outline-none transition focus:border-brand-500 sm:w-auto">
                    <option value="featured">Sort by: Featured</option>
                    <option value="newest">Newest</option>
                    <option value="price_asc">Price: Low to High</option>
                    <option value="price_desc">Price: High to Low</option>
                    <option value="rating">Top rated</option>
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-mute" />
                </div>
              </div>
            </div>

            {error && <div className="mb-6 flex flex-col items-start justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4 sm:flex-row sm:items-center"><p className="text-sm text-red-700">{error}</p><button onClick={() => setReloadKey((value) => value + 1)} className="inline-flex items-center gap-2 text-sm font-semibold text-red-700"><RefreshCw className="h-4 w-4" /> Retry</button></div>}

            {loading ? (
              <div className="grid grid-cols-2 gap-x-4 gap-y-10 lg:gap-x-6 xl:grid-cols-3">{Array.from({ length: PAGE_SIZE }).map((_, index) => <ProductSkeleton key={index} />)}</div>
            ) : products.length > 0 ? (
              <div className="grid grid-cols-2 gap-x-4 gap-y-10 lg:gap-x-6 xl:grid-cols-3">{products.map((product) => <ProductCard key={product.id} product={product} />)}</div>
            ) : !error ? (
              <div className="rounded-2xl border border-dashed border-line px-6 py-16 text-center"><div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-sand"><Search className="h-6 w-6 text-ink-mute" /></div><h3 className="mt-4 text-lg font-semibold">No products found</h3><p className="mt-2 text-sm text-ink-soft">{selectedCategory ? 'There are currently no available products in this category.' : 'Try changing your search or filters.'}</p><button onClick={resetFilters} className="mt-5 rounded-full bg-ink px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-700">Clear filters</button></div>
            ) : null}

            {!loading && totalPages > 1 && (
              <nav className="mt-14 flex flex-wrap items-center justify-center gap-2 text-sm font-medium" aria-label="Pagination">
                <button disabled={page <= 1} onClick={() => setPage((current) => Math.max(1, current - 1))} className="flex h-10 w-10 items-center justify-center rounded-full border border-line text-ink-mute transition hover:bg-sand disabled:cursor-not-allowed disabled:opacity-40" aria-label="Previous page"><ChevronLeft className="h-4 w-4" /></button>
                {Array.from({ length: totalPages }, (_, index) => index + 1).slice(Math.max(0, Math.min(page - 2, totalPages - 3)), Math.max(3, Math.min(page - 2, totalPages - 3)) + 3).map((number) => (
                  <button key={number} onClick={() => setPage(number)} aria-current={page === number ? 'page' : undefined} className={`h-10 w-10 rounded-full transition ${page === number ? 'bg-ink text-white' : 'hover:bg-sand'}`}>{number}</button>
                ))}
                <button disabled={page >= totalPages} onClick={() => setPage((current) => Math.min(totalPages, current + 1))} className="flex h-10 w-10 items-center justify-center rounded-full border border-line transition hover:bg-sand disabled:cursor-not-allowed disabled:opacity-40" aria-label="Next page"><ChevronRight className="h-4 w-4" /></button>
              </nav>
            )}
          </div>
        </div>
      </div>
    </>
  );
}

export default function ShopPage() {
  return <Suspense fallback={<div className="container-x py-16 text-sm text-ink-soft">Loading shop...</div>}><ShopContent /></Suspense>;
}
