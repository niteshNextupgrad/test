import Link from 'next/link';
import { ArrowRight, ArrowUpRight, Shirt, Headphones, Lamp, Watch, ShoppingBag } from 'lucide-react';
import ProductCard from '@/components/ui/ProductCard';
import TrackedBanner from '@/components/ui/TrackedBanner';


const catIcons = { shirt: Shirt, clothing: Shirt, apparel: Shirt, headphones: Headphones, electronics: Headphones, lamp: Lamp, home: Lamp, watch: Watch, accessories: Watch };
const categoryTones = [
  'from-[#e9dccb] to-[#cdb89a]',
  'from-[#cfdcd6] to-[#9fbbad]',
  'from-[#f1d9ce] to-[#dfae98]',
  'from-[#dcd6e8] to-[#b4a9d1]',
];

const API_URL = process.env.NEXT_PUBLIC_API_URL;

async function storefrontGet(path) {
  if (!API_URL) return null;
  try {
    const response = await fetch(`${API_URL}${path}`, { cache: 'no-store' });
    if (!response.ok) return null;
    const result = await response.json();
    return result?.success ? result.data : null;
  } catch {
    return null;
  }
}

function toCardProduct(product) {
  const hasDiscount = product.discountedPrice != null && Number(product.discountedPrice) < Number(product.price);
  return {
    id: product._id,
    _id: product._id,
    name: product.name,
    category: product.category?.name || 'Uncategorized',
    price: Number(hasDiscount ? product.discountedPrice : product.price) || 0,
    oldPrice: hasDiscount ? Number(product.price) : null,
    rating: Number(product.ratingsAverage) || 0,
    reviews: Number(product.ratingsCount) || 0,
    badge: hasDiscount ? 'Sale' : null,
    image: product.images?.[0] || '',
    tone: 'from-[#e9e4dc] to-[#c8c0b3]',
    icon: 'bag',
    stock: Number(product.stock) || 0,
    sizes: [...new Set((product.variants || []).map((item) => item.size).filter(Boolean))],
    isAvailable: product.isAvailable !== false,
  };
}

export default async function HomePage() {
  const [categoryData, featuredData, newestData, bannerData, storeSettings] = await Promise.all([
    storefrontGet('/categories'),
    storefrontGet('/products?limit=4&sort=featured'),
    storefrontGet('/products?limit=4&sort=newest'),
    storefrontGet('/storefront/banners'),
    storefrontGet('/storefront/settings'),
  ]);
  if (storeSettings?.maintenanceMode) return <main className="container-x flex min-h-[70vh] items-center justify-center py-20 text-center"><div className="max-w-xl"><p className="eyebrow">We will be right back</p><h1 className="mt-3 text-4xl font-semibold">{storeSettings.storeName || 'MyStore'} is under maintenance</h1><p className="mt-4 text-ink-soft">We are making improvements. Please check back shortly.</p></div></main>;
  const categories = (Array.isArray(categoryData) ? categoryData : []).filter((category) => Number(category.productCount) > 0).sort((a, b) => Number(b.productCount) - Number(a.productCount));
  const products = Array.isArray(featuredData?.products) ? featuredData.products.map(toCardProduct) : [];
  const newArrivals = Array.isArray(newestData?.products) ? newestData.products.map(toCardProduct) : [];
  const activeBanners = Array.isArray(bannerData) ? bannerData : [];
  const promoBanner = activeBanners.find((banner) => ['Promotional Banner', 'Homepage Secondary', 'Homepage Hero'].includes(banner.placement));

  return (
    <div className="flex flex-col">
      {/* ---------------- HERO ---------------- */}
      <section className="relative overflow-hidden bg-sand">
        <div className="absolute -left-24 top-10 h-72 w-72 rounded-full bg-brand-100/70 blur-3xl" />
        <div className="absolute -right-20 bottom-0 h-80 w-80 rounded-full bg-accent-soft blur-3xl" />

        <div className="container-x relative grid items-center gap-12 py-16 md:py-24 lg:grid-cols-2">
          <div className="animate-fade-up">
            <span className="inline-flex items-center gap-2 rounded-full border border-line bg-white px-4 py-1.5 text-xs font-semibold text-ink-soft">
              <span className="h-1.5 w-1.5 rounded-full bg-accent" /> New season collection is here
            </span>
            <h1 className="mt-6 text-5xl font-semibold leading-[1.05] md:text-7xl">
              Made to last.<br />
              <span className="italic text-brand-600">Designed to love.</span>
            </h1>
            <p className="mt-6 max-w-lg text-lg leading-relaxed text-ink-soft">
              Discover everyday essentials, thoughtful design and products selected for quality. Explore the latest additions to our store.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/shop" className="btn-primary px-8 py-4">
                Shop the collection <ArrowRight className="h-4 w-4" />
              </Link>
              <Link href="/about" className="btn-outline px-8 py-4">Our story</Link>
            </div>

            <div className="mt-10 flex flex-wrap items-center gap-8">
              <div><p className="font-display text-3xl font-semibold">{categories.length}</p><p className="mt-1 text-xs text-ink-mute">Active categories</p></div>
              <div><p className="font-display text-3xl font-semibold">{Number(featuredData?.total) || products.length}</p><p className="mt-1 text-xs text-ink-mute">Available products</p></div>
            </div>
          </div>

          {/* Hero visual: layered product tiles */}
          <div className="relative mx-auto hidden h-[520px] w-full max-w-lg lg:block">
            <div className="absolute right-0 top-0 h-[360px] w-[300px] rotate-3 overflow-hidden rounded-[2rem] bg-gradient-to-br from-[#e5d3c2] to-[#c19b7a] shadow-xl">
              <Shirt className="absolute inset-0 m-auto h-28 w-28 text-white/70" strokeWidth={1} />
            </div>
            <div className="absolute bottom-0 left-0 h-[300px] w-[260px] -rotate-6 overflow-hidden rounded-[2rem] bg-gradient-to-br from-[#cfdcd6] to-[#7fa595] shadow-xl">
              <Headphones className="absolute inset-0 m-auto h-24 w-24 text-white/70" strokeWidth={1} />
            </div>
            <div className="absolute bottom-10 right-4 rounded-2xl bg-white p-4 shadow-2xl">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-mute">Featured product</p>
              <p className="mt-1 font-semibold">{products[0]?.name || "Explore our collection"}</p>
              <div className="mt-2 flex items-center justify-between gap-6">
                <span className="font-bold">{products[0] ? new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(products[0].price) : "Shop now"}</span>
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-600 text-white"><ArrowUpRight className="h-4 w-4" /></span>
              </div>
            </div>
            <div className="absolute left-6 top-8 rounded-full bg-accent px-4 py-2 text-sm font-bold text-white shadow-lg">
              Explore featured products
            </div>
          </div>
        </div>
      </section>

      {/* ---------------- SHOP BY CATEGORY ---------------- */}
      <section className="py-20">
        <div className="container-x">
          <div className="mb-10 flex items-end justify-between gap-4">
            <div>
              <p className="eyebrow">Browse</p>
              <h2 className="mt-2 text-3xl font-semibold md:text-4xl">Shop by category</h2>
            </div>
            <Link href="/shop" className="hidden items-center gap-1 text-sm font-semibold text-brand-600 hover:underline sm:flex">
              All categories <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4 lg:gap-6">
            {categories.slice(0, 4).map((category, index) => {
              const key = String(category.slug || category.name || '').toLowerCase();
              const Icon = catIcons[key] || Object.entries(catIcons).find(([name]) => key.includes(name))?.[1] || ShoppingBag;
              return (
                <Link key={category._id} href={`/shop?category=${encodeURIComponent(category.slug || category._id)}`}
                  className={`group relative flex aspect-[4/5] flex-col justify-end overflow-hidden rounded-2xl bg-gradient-to-br p-5 ${categoryTones[index % categoryTones.length]}`}>
                  <Icon className="absolute right-5 top-5 h-20 w-20 text-white/60 transition duration-500 group-hover:-translate-y-1 group-hover:scale-110 group-hover:rotate-6" strokeWidth={1} />
                  <div className="relative">
                    <h3 className="text-xl font-semibold">{category.name}</h3>
                    <p className="mt-1 flex items-center gap-1 text-sm text-ink/70">
                      {Number(category.productCount) || 0} items
                      <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
                    </p>
                  </div>
                </Link>
              );
            })}
            {categories.length === 0 && <p className="col-span-full text-sm text-ink-soft">Categories will appear here when they are added in the admin dashboard.</p>}
          </div>
        </div>
      </section>

      {/* ---------------- TRENDING ---------------- */}
      <section className="pb-20">
        <div className="container-x">
          <div className="mb-10 flex items-end justify-between gap-4">
            <div>
              <p className="eyebrow">Handpicked</p>
              <h2 className="mt-2 text-3xl font-semibold md:text-4xl">Trending now</h2>
            </div>
            <Link href="/shop" className="flex items-center gap-1 text-sm font-semibold text-brand-600 hover:underline">
              View all <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-x-4 gap-y-10 lg:grid-cols-4 lg:gap-x-6">
            {products.map((p) => <ProductCard key={p.id} product={p} />)}
            {products.length === 0 && <p className="col-span-full text-sm text-ink-soft">No products are available yet. Add products from your admin dashboard.</p>}
          </div>
        </div>
      </section>

      {/* ---------------- LIVE PROMOTIONAL BANNER ---------------- */}
      {promoBanner && (
        <section className="pb-20">
          <div className="container-x">
            <TrackedBanner banner={promoBanner} />
          </div>
        </section>
      )}

      {/* ---------------- NEW ARRIVALS ---------------- */}
      <section className="pb-20">
        <div className="container-x">
          <div className="mb-10 flex items-end justify-between gap-4">
            <div>
              <p className="eyebrow">Just landed</p>
              <h2 className="mt-2 text-3xl font-semibold md:text-4xl">New arrivals</h2>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-x-4 gap-y-10 lg:grid-cols-4 lg:gap-x-6">
            {newArrivals.map((p) => <ProductCard key={p.id} product={p} />)}
            {newArrivals.length === 0 && <p className="col-span-full text-sm text-ink-soft">New arrivals will appear here when products are added.</p>}
          </div>
        </div>
      </section>

    </div>
  );
}
