import Link from 'next/link';
import {
  ArrowRight,
  ArrowUpRight,
  Shirt,
  Headphones,
  Lamp,
  Watch,
  ShoppingBag,
  Sparkles,
  Tag,
  Truck,
  ShieldCheck,
  RefreshCcw,
  Star,
} from 'lucide-react';

import ProductCard from '@/components/ui/ProductCard';
import { getProductDisplayPricing, getProductDisplayStock } from '@/lib/product-pricing';
import TrackedBanner from '@/components/ui/TrackedBanner';
import { RecentProductsSection } from '@/components/product/ProductEngagement';

const API_URL = process.env.NEXT_PUBLIC_API_URL;

export const metadata = {
  title: 'Shop Clothing, Electronics, Mobiles & Home Essentials',
  description: 'Explore quality clothing, electronics, mobiles and home essentials at MyStore. Discover new arrivals, compare prices and shop online.',
  alternates: { canonical: '/' },
  openGraph: {
    title: 'Shop quality products online | MyStore',
    description: 'Discover clothing, electronics, mobiles and home essentials at MyStore.',
    url: '/',
    type: 'website',
  },
};

const catIcons = {
  shirt: Shirt,
  clothing: Shirt,
  apparel: Shirt,
  fashion: Shirt,
  headphones: Headphones,
  electronics: Headphones,
  lamp: Lamp,
  home: Lamp,
  furniture: Lamp,
  watch: Watch,
  accessories: Watch,
};

const categoryTones = [
  'from-[#e9dccb] to-[#cdb89a]',
  'from-[#cfdcd6] to-[#9fbbad]',
  'from-[#f1d9ce] to-[#dfae98]',
  'from-[#dcd6e8] to-[#b4a9d1]',
  'from-[#e5d9c8] to-[#c3a98b]',
  'from-[#d5e0e7] to-[#a5b9c9]',
  'from-[#eadbdc] to-[#c9a6a9]',
  'from-[#d9e2d2] to-[#a7ba9b]',
];

async function storefrontGet(path) {
  if (!API_URL) return null;

  try {
    const response = await fetch(`${API_URL}${path}`, {
      cache: 'no-store',
    });

    if (!response.ok) return null;

    const result = await response.json();

    return result?.success ? result.data : null;
  } catch (error) {
    console.error(`Storefront API error (${path}):`, error);
    return null;
  }
}

function toCardProduct(product) {
  const pricing = getProductDisplayPricing(product);
  return {
    id: product._id,
    _id: product._id,
    name: product.name,
    category: product.category?.name || 'Uncategorized',
    price: pricing.price,
    oldPrice: pricing.oldPrice,
    pricePrefix: pricing.pricePrefix,
    rating: Number(product.ratingsAverage) || 0,
    reviews: Number(product.ratingsCount) || 0,
    badge: pricing.oldPrice ? 'Sale' : null,
    image: product.images?.[0] || '',
    tone: 'from-[#e9e4dc] to-[#c8c0b3]',
    icon: 'bag',
    stock: getProductDisplayStock(product),
    sizes: [...new Set((product.variants || []).map((item) => item.size).filter(Boolean))],
    hasVariants: Array.isArray(product.variants) && product.variants.length > 0,
    isAvailable: product.isAvailable !== false,
  };
}

function formatPrice(price) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Number(price) || 0);
}

function getCategoryIcon(category) {
  const key = String(
    category.slug || category.name || ''
  ).toLowerCase();

  return (
    catIcons[key] ||
    Object.entries(catIcons).find(([name]) =>
      key.includes(name)
    )?.[1] ||
    ShoppingBag
  );
}

function ProductShowcase({ products }) {
  const showcase = products.slice(0, 3);

  if (showcase.length === 0) {
    return (
      <div className="relative flex h-[420px] items-center justify-center rounded-[2rem] bg-gradient-to-br from-[#e9dccb] via-[#d8e2dc] to-[#dcd6e8] dark:from-brand-50 dark:via-sand dark:to-brand-100 lg:h-[520px]">
        <div className="text-center">
          <ShoppingBag className="mx-auto h-24 w-24 text-brand-600/50" />
          <p className="mt-4 text-lg font-semibold text-ink">
            Explore our collection
          </p>
          <Link href="/shop" className="mt-3 inline-flex items-center gap-2 text-sm font-semibold text-brand-600">
            Shop now <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    );
  }

  const mainProduct = showcase[0];
  const secondProduct = showcase[1];
  const thirdProduct = showcase[2];

  return (
    <div className="relative mx-auto h-[430px] w-full max-w-lg lg:h-[540px]">

      {/* Main product image */}
      <div className="absolute right-2 top-2 h-[340px] w-[72%] overflow-hidden rounded-[2rem] bg-[#e9e4dc] shadow-xl dark:bg-sand lg:right-0 lg:h-[410px] lg:w-[72%]">
        {mainProduct.image ? (
          <img
            src={mainProduct.image}
            alt={mainProduct.name}
            className="h-full w-full object-cover transition duration-700 hover:scale-105"
          />
        ) : (
          <ShoppingBag className="absolute inset-0 m-auto h-24 w-24 text-ink/30" />
        )}

        <div className="absolute left-4 top-4 rounded-full bg-surface/90 px-4 py-2 text-xs font-semibold text-ink backdrop-blur">
          Featured collection
        </div>
      </div>

      {/* Second product */}
      {secondProduct && (
        <div className="absolute bottom-2 left-0 z-10 h-[220px] w-[48%] overflow-hidden rounded-[1.6rem] border-4 border-surface bg-[#cfdcd6] shadow-2xl dark:bg-sand lg:bottom-0 lg:h-[270px]">
          {secondProduct.image ? (
            <img
              src={secondProduct.image}
              alt={secondProduct.name}
              className="h-full w-full object-cover"
            />
          ) : (
            <ShoppingBag className="absolute inset-0 m-auto h-16 w-16 text-ink/30" />
          )}
        </div>
      )}

      {/* Third product floating card */}
      {thirdProduct && (
        <div className="absolute bottom-12 right-0 z-20 w-[68%] rounded-2xl border border-line bg-surface/95 p-3 shadow-2xl backdrop-blur lg:bottom-14 lg:w-[62%]">
          <div className="flex items-center gap-3">
            <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-sand">
              {thirdProduct.image ? (
                <img
                  src={thirdProduct.image}
                  alt={thirdProduct.name}
                  className="h-full w-full object-cover"
                />
              ) : (
                <ShoppingBag className="m-auto mt-4 h-8 w-8 text-ink/30" />
              )}
            </div>

            <div className="min-w-0 flex-1">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-ink-mute">
                Discover
              </p>
              <p className="truncate text-sm font-semibold text-ink">
                {thirdProduct.name}
              </p>
              <p className="mt-1 font-bold text-brand-600">
                {formatPrice(thirdProduct.price)}
              </p>
            </div>

            <Link
              href="/shop"
              aria-label="Explore products"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-600 text-white transition hover:bg-brand-700"
            >
              <ArrowUpRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      )}

      {/* Decorative label */}
      <div className="absolute bottom-3 left-2 z-20 rounded-full bg-accent px-4 py-2 text-xs font-bold text-white shadow-lg lg:bottom-5 lg:left-5">
        Curated for everyday living
      </div>
    </div>
  );
}

function SectionHeading({ eyebrow, title, description, href = '/shop', linkText = 'View all' }) {
  return (
    <div className="mb-9 flex items-end justify-between gap-4">
      <div>
        <p className="eyebrow">{eyebrow}</p>
        <h2 className="mt-2 text-3xl font-semibold md:text-4xl">
          {title}
        </h2>
        {description && (
          <p className="mt-2 max-w-xl text-sm text-ink-soft">
            {description}
          </p>
        )}
      </div>

      <Link
        href={href}
        className="flex shrink-0 items-center gap-1 text-sm font-semibold text-brand-600 transition hover:gap-2"
      >
        <span className="hidden sm:inline">{linkText}</span>
        <ArrowRight className="h-4 w-4" />
      </Link>
    </div>
  );
}

export default async function HomePage() {
  const [
    categoryData,
    featuredData,
    newestData,
    offerData,
    bannerData,
    storeSettings,
  ] = await Promise.all([
    storefrontGet('/categories'),
    storefrontGet('/products?limit=4&sort=featured'),
    storefrontGet('/products?limit=4&sort=newest'),
    storefrontGet('/products?limit=4&onSale=true&sort=discount_desc'),
    storefrontGet('/storefront/banners'),
    storefrontGet('/storefront/settings'),
  ]);

  // Maintenance mode
  if (storeSettings?.maintenanceMode) {
    return (
      <main className="container-x flex min-h-[70vh] items-center justify-center py-20 text-center">
        <div className="max-w-xl">
          <p className="eyebrow">We will be right back</p>
          <h1 className="mt-3 text-4xl font-semibold">
            {storeSettings.storeName || 'MyStore'} is under maintenance
          </h1>
          <p className="mt-4 text-ink-soft">
            We are making improvements. Please check back shortly.
          </p>
        </div>
      </main>
    );
  }

  // Dynamic categories
  const categories = (
    Array.isArray(categoryData) ? categoryData : []
  )
    .filter((category) => Number(category.productCount) > 0)
    .sort(
      (a, b) =>
        Number(b.productCount) - Number(a.productCount)
    );

  // Dynamic products
  const products = Array.isArray(featuredData?.products)
    ? featuredData.products.map(toCardProduct)
    : [];

  const newArrivals = Array.isArray(newestData?.products)
    ? newestData.products.map(toCardProduct)
    : [];

  const specialOffers = Array.isArray(offerData?.products)
    ? offerData.products.map(toCardProduct)
    : [];

  // Dynamic banners
  const activeBanners = Array.isArray(bannerData)
    ? bannerData
    : [];

  const homepageBanners = activeBanners.filter((banner) =>
    [
      'Homepage Hero',
      'Homepage Secondary',
      'Promotional Banner',
      'Mobile Banner',
    ].includes(banner.placement)
  );

  const heroProducts = [
    ...products,
    ...newArrivals.filter(
      (item) => !products.some((product) => product.id === item.id)
    ),
  ];

  const displayedCategories = categories.slice(0, 8);

  const totalProducts = Number(featuredData?.total) || products.length;

  return (
    <div className="flex flex-col overflow-hidden">

      {/* ================= HERO ================= */}
      <section className="relative overflow-hidden bg-sand">
        <div className="absolute -left-24 top-10 h-72 w-72 rounded-full bg-brand-100/70 blur-3xl" />
        <div className="absolute -right-20 bottom-0 h-80 w-80 rounded-full bg-accent-soft blur-3xl" />

        <div className="container-x relative grid items-center gap-10 py-14 md:py-20 lg:grid-cols-2 lg:gap-14">

          {/* Hero content */}
          <div className="relative z-10 animate-fade-up">
            <span className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-4 py-2 text-xs font-semibold text-ink-soft shadow-sm">
              <ShoppingBag className="h-4 w-4 text-accent" />
              Discover your next favourite
            </span>

            <h1 className="mt-7 max-w-2xl text-5xl font-semibold leading-[1.08] tracking-tight md:text-6xl lg:text-7xl">
              Find things
              <br />
              <span className="italic text-brand-600">
                worth loving.
              </span>
            </h1>

            <p className="mt-6 max-w-lg text-base leading-relaxed text-ink-soft md:text-lg">
              Explore thoughtfully selected products across fashion,
              electronics, home and everyday essentials.
              Quality finds, all in one place.
            </p>

            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/shop"
                className="btn-primary px-7 py-4"
              >
                Explore collection
                <ArrowRight className="h-4 w-4" />
              </Link>

              <Link
                href="/shop?onSale=true"
                className="btn-outline px-7 py-4"
              >
                Discover offers
              </Link>
            </div>

            {/* Dynamic store statistics */}
            <div className="mt-10 flex flex-wrap gap-8 border-t border-line pt-7">
              <div>
                <p className="font-display text-3xl font-semibold">
                  {categories.length}
                </p>
                <p className="mt-1 text-xs text-ink-mute">
                  Active categories
                </p>
              </div>

              <div>
                <p className="font-display text-3xl font-semibold">
                  {totalProducts}
                </p>
                <p className="mt-1 text-xs text-ink-mute">
                  Featured products
                </p>
              </div>

              <div>
                <p className="font-display text-3xl font-semibold">
                  {specialOffers.length}
                </p>
                <p className="mt-1 text-xs text-ink-mute">
                  Special offers
                </p>
              </div>
            </div>
          </div>

          {/* Real database product images */}
          <div className="relative">
            <ProductShowcase products={heroProducts} />
          </div>
        </div>
      </section>

      {/* ================= TRUST BENEFITS ================= */}
      <section className="border-b border-line bg-surface py-6">
        <div className="container-x grid grid-cols-2 gap-6 md:grid-cols-4">

          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-600">
              <Truck className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-semibold">Easy shopping</p>
              <p className="text-xs text-ink-mute">Browse with ease</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-600">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-semibold">Secure checkout</p>
              <p className="text-xs text-ink-mute">Protected shopping</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-600">
              <RefreshCcw className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-semibold">Easy returns</p>
              <p className="text-xs text-ink-mute">Subject to policy</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-600">
              <ShoppingBag className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-semibold">Curated products</p>
              <p className="text-xs text-ink-mute">Explore our store</p>
            </div>
          </div>

        </div>
      </section>

      {/* ================= CATEGORIES ================= */}
      <section className="py-16 md:py-20">
        <div className="container-x">

          <SectionHeading
            eyebrow="Explore the store"
            title="Shop by category"
            description="Find exactly what you are looking for, from everyday essentials to something special."
            href="/shop"
            linkText="All categories"
          />

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 lg:gap-6">

            {displayedCategories.map((category, index) => {
              const Icon = getCategoryIcon(category);

              const imageUrl =
                typeof category.image === 'string'
                  ? category.image.trim()
                  : '';

              return (
                <Link
                  key={category._id}
                  href={`/shop?category=${encodeURIComponent(
                    category.slug || category._id
                  )}`}
                  className={`group relative flex aspect-[4/5] flex-col justify-end overflow-hidden rounded-2xl bg-gradient-to-br p-4 sm:p-5 ${categoryTones[index % categoryTones.length]
                    }`}
                >

                  {imageUrl ? (
                    <img
                      src={imageUrl}
                      alt={category.name}
                      loading="lazy"
                      className="absolute inset-0 h-full w-full object-cover transition duration-700 group-hover:scale-110"
                    />
                  ) : (
                    <Icon
                      className="absolute right-5 top-5 h-20 w-20 text-white/60 transition duration-500 group-hover:-translate-y-1 group-hover:scale-110"
                      strokeWidth={1}
                    />
                  )}

                  <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-transparent" />

                  <div className="relative z-10 text-white">
                    <h3 className="text-lg font-semibold sm:text-xl">
                      {category.name}
                    </h3>

                    <p className="mt-1 flex items-center gap-2 text-sm text-white/80">
                      {Number(category.productCount) || 0} products
                      <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
                    </p>
                  </div>
                </Link>
              );
            })}

            {categories.length === 0 && (
              <p className="col-span-full py-10 text-center text-sm text-ink-soft">
                Categories will appear here when products are added.
              </p>
            )}

          </div>

          {categories.length > 8 && (
            <div className="mt-7 text-center">
              <Link
                href="/shop"
                className="btn-outline inline-flex px-7 py-3"
              >
                Explore all {categories.length} categories
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          )}

        </div>
      </section>

      {/* ================= TRENDING PRODUCTS ================= */}
      <section className="bg-paper py-16 md:py-20">
        <div className="container-x">

          <SectionHeading
            eyebrow="Popular picks"
            title="Trending now"
            description="Explore our highest-rated products and customer favourites."
          />

          <div className="grid grid-cols-2 gap-x-4 gap-y-9 lg:grid-cols-4 lg:gap-x-6">
            {products.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
              />
            ))}

            {products.length === 0 && (
              <p className="col-span-full py-10 text-center text-sm text-ink-soft">
                Products will appear here when they are available.
              </p>
            )}
          </div>

        </div>
      </section>

      {/* ================= PROMOTIONAL BANNERS ================= */}
      {homepageBanners.length > 0 && (
        <section className="py-16 md:py-20">
          <div className="container-x space-y-5">
            {homepageBanners.map((banner) => (
              <TrackedBanner
                key={banner._id}
                banner={banner}
                compact={banner.placement !== 'Homepage Hero'}
              />
            ))}
          </div>
        </section>
      )}

      {/* ================= SPECIAL OFFERS ================= */}
      {specialOffers.length > 0 && (
        <section className="py-16 md:py-20">
          <div className="container-x">

            <div className="mb-9 flex items-end justify-between gap-4">
              <div>
                <p className="eyebrow flex items-center gap-2">
                  <Tag className="h-4 w-4" />
                  Limited-time savings
                </p>

                <h2 className="mt-2 text-3xl font-semibold md:text-4xl">
                  Special offers
                </h2>

                <p className="mt-2 text-sm text-ink-soft">
                  Discover products available at special prices.
                </p>
              </div>

              <Link
                href="/shop?onSale=true"
                className="flex shrink-0 items-center gap-1 text-sm font-semibold text-brand-600 hover:gap-2"
              >
                <span className="hidden sm:inline">All offers</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="grid grid-cols-2 gap-x-4 gap-y-9 lg:grid-cols-4 lg:gap-x-6">
              {specialOffers.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                />
              ))}
            </div>

          </div>
        </section>
      )}

      {/* ================= NEW ARRIVALS ================= */}
      <section className="bg-paper py-16 md:py-20">
        <div className="container-x">

          <SectionHeading
            eyebrow="Freshly added"
            title="New arrivals"
            description="Take a look at the latest products added to our collection."
            href="/shop?sort=newest"
            linkText="Explore new arrivals"
          />

          <div className="grid grid-cols-2 gap-x-4 gap-y-9 lg:grid-cols-4 lg:gap-x-6">
            {newArrivals.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
              />
            ))}

            {newArrivals.length === 0 && (
              <p className="col-span-full py-10 text-center text-sm text-ink-soft">
                New arrivals will appear here when products are added.
              </p>
            )}
          </div>

        </div>
      </section>
      {/* ================= RECENTLY VIEWED PRODUCTS ================= */}
      <RecentProductsSection />
      {/* ================= FINAL SHOP CTA ================= */}
      <section className="py-16 md:py-20">
        <div className="container-x">
          <div className="relative overflow-hidden rounded-[2rem] bg-[#292c29] px-6 py-14 text-center text-white sm:px-12 md:py-20">

            <div className="absolute -left-20 -top-24 h-64 w-64 rounded-full bg-brand-600/30 blur-3xl" />
            <div className="absolute -bottom-24 -right-20 h-64 w-64 rounded-full bg-accent/30 blur-3xl" />

            <div className="relative z-10 mx-auto max-w-2xl">
              <ShoppingBag className="mx-auto h-8 w-8 text-[#d6b98d]" strokeWidth={1.5} />
              <p className="mt-5 text-xs font-semibold uppercase tracking-[0.25em] text-white/60">
                Your next favourite awaits
              </p>

              <h2 className="mt-4 text-3xl font-semibold md:text-5xl">
                A little something
                <span className="block italic text-[#d6b98d]">
                  for every day.
                </span>
              </h2>

              <p className="mx-auto mt-5 max-w-lg text-sm leading-relaxed text-white/65 md:text-base">
                Explore our growing collection and discover products
                that make everyday living better.
              </p>

              <Link
                href="/shop"
                className="mt-8 inline-flex items-center gap-3 rounded-full bg-white px-8 py-4 text-sm font-semibold text-ink transition hover:bg-[#e9dccb]"
              >
                Start exploring
                <ArrowUpRight className="h-4 w-4" />
              </Link>
            </div>

          </div>
        </div>
      </section>

    </div>
  );
}