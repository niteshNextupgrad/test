import { notFound } from 'next/navigation';
import Link from 'next/link';
import { Truck, ShieldCheck, RotateCcw, Check, Star } from 'lucide-react';
import PageHeader from '@/components/ui/PageHeader';
import ProductGallery from '@/components/ui/ProductGallery';
import ProductCard from '@/components/ui/ProductCard';
import ProductActions from '@/components/ui/ProductActions';
import Rating from '@/components/ui/Rating';
import { RecentViewTracker, CompareButton, PriceAlertForm, ProductQuestions } from '@/components/product/ProductEngagement';
import { getProductDisplayPricing, getProductDisplayStock } from '@/lib/product-pricing';

const API_URL = process.env.NEXT_PUBLIC_API_URL;
const isMongoId = (value) => /^[a-f\d]{24}$/i.test(String(value || ''));
const money = (value) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(Number(value) || 0);

function mapProduct(product) {
  const pricing = getProductDisplayPricing(product);
  const baseDiscount = Number(product.discountedPrice);
  const hasBaseDiscount = Number.isFinite(baseDiscount) && baseDiscount > 0 && baseDiscount < Number(product.price);
  return {
    ...product,
    id: product._id,
    category: product.category?.name || 'Uncategorized',
    price: pricing.price,
    stock: getProductDisplayStock(product),
    pricePrefix: pricing.pricePrefix,
    regularPrice: Number(product.price) || 0,
    discountedPrice: hasBaseDiscount ? baseDiscount : null,
    oldPrice: pricing.oldPrice,
    rating: Number(product.ratingsAverage) || 0,
    reviews: Number(product.ratingsCount) || 0,
    image: product.variants?.find((item) => Number(item.stock || 0) > 0 && item.images?.length)?.images?.[0] || product.images?.[0] || '',
    tone: 'from-[#e9e4dc] to-[#c8c0b3]',
    icon: 'bag',
    sizes: [...new Set((product.variants || []).map((item) => item.size).filter(Boolean))],
    variants: product.variants || [],
    attributes: product.attributes || {},
  };
}

async function fetchProduct(id) {
  if (!API_URL) throw new Error('NEXT_PUBLIC_API_URL is not configured');
  const response = await fetch(`${API_URL}/products/${id}`, { cache: 'no-store' });
  const result = await response.json();
  if (!response.ok || !result?.success || !result.data) return null;
  return result.data;
}

async function fetchRelated(categoryId, currentId) {
  if (!API_URL || !categoryId) return [];
  try {
    const params = new URLSearchParams({ category: categoryId, limit: '4', sort: 'featured' });
    const response = await fetch(`${API_URL}/products?${params.toString()}`, { cache: 'no-store' });
    const result = await response.json();
    if (!response.ok || !result?.success) return [];
    return (result.data?.products || []).filter((item) => String(item._id) !== String(currentId)).slice(0, 4).map(mapProduct);
  } catch {
    return [];
  }
}

async function fetchReviews(productId) {
  if (!API_URL) return [];
  try {
    const response = await fetch(`${API_URL}/reviews/product/${productId}`, { cache: 'no-store' });
    const result = await response.json();
    if (!response.ok || !result?.success) return [];
    return Array.isArray(result.data) ? result.data : [];
  } catch {
    return [];
  }
}

// "Nitesh Verma" -> "Nitesh V." so customers' full names are not shown publicly.
const publicName = (name) => {
  const parts = String(name || 'Customer').trim().split(/\s+/);
  return parts.length > 1 ? `${parts[0]} ${parts[parts.length - 1][0].toUpperCase()}.` : parts[0];
};

export async function generateMetadata({ params }) {
  const { id } = await params;
  if (!isMongoId(id)) {
    return { title: 'Product not found', robots: { index: false, follow: false } };
  }

  const rawProduct = await fetchProduct(id).catch(() => null);
  if (!rawProduct) {
    return { title: 'Product not found', robots: { index: false, follow: false } };
  }

  const title = `${rawProduct.name} online`;
  const description = String(rawProduct.description || `Shop ${rawProduct.name} at MyStore.`)
    .replace(/\s+/g, ' ')
    .slice(0, 155);
  const image = rawProduct.images?.[0];

  return {
    title,
    description,
    alternates: { canonical: `/product/${rawProduct._id}` },
    openGraph: {
      type: 'website',
      title,
      description,
      images: image ? [{ url: image, alt: rawProduct.name }] : [],
    },
    twitter: {
      card: image ? 'summary_large_image' : 'summary',
      title,
      description,
      images: image ? [image] : [],
    },
  };
}

export default async function ProductDetailsPage({ params }) {
  const { id } = await params;
  let product;
  let related = [];
  let reviews = [];
  let productId = null;

  if (isMongoId(id)) {
    const rawProduct = await fetchProduct(id).catch(() => null);
    if (!rawProduct) notFound();
    product = mapProduct(rawProduct);
    productId = rawProduct._id;
    [related, reviews] = await Promise.all([fetchRelated(rawProduct.category?._id, rawProduct._id), fetchReviews(rawProduct._id)]);
  } else {
    notFound();
  }

  const discount = product.oldPrice ? Math.round(((product.oldPrice - product.price) / product.oldPrice) * 100) : null;
  const description = product.description || 'Experience the quality of this carefully selected product.';
  const productDetails = Object.entries({
    ...Object.fromEntries((product.specifications || []).filter((item) => item?.key && item?.value).map((item) => [item.key, item.value])),
    ...(product.attributes || {}),
  });

  const productSchema = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    description,
    image: (product.images?.length ? product.images : [product.image]).filter(Boolean),
    brand: product.brand ? { '@type': 'Brand', name: product.brand } : undefined,
    offers: {
      '@type': 'Offer',
      priceCurrency: 'INR',
      price: Number(product.price) || 0,
      availability: Number(product.stock) > 0
        ? 'https://schema.org/InStock'
        : 'https://schema.org/OutOfStock',
      url: `${process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'}/product/${productId}`,
    },
    aggregateRating: Number(product.reviews) > 0 ? {
      '@type': 'AggregateRating',
      ratingValue: Number(product.rating) || 0,
      reviewCount: Number(product.reviews) || 0,
    } : undefined,
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(productSchema).replace(/</g, '\\u003c'),
        }}
      />
      <PageHeader title={product.name} crumbs={[{ label: 'Shop', href: '/shop' }, { label: product.category }]} />
      <RecentViewTracker product={{ ...product, _id: productId }} />
      <div className="container-x py-12">
        <div className="grid gap-10 lg:grid-cols-2 lg:gap-16">
          <div className="lg:sticky lg:top-40 lg:self-start">
            <ProductGallery product={product} />
          </div>

          <div>
            <p className="eyebrow">{product.category}</p>
            <h2 className="mt-2 text-3xl font-semibold md:text-4xl">{product.name}</h2>
            <div className="mt-4 flex items-center gap-3"><Rating value={product.rating} size="w-4 h-4" /><span className="text-sm font-medium">{Number(product.rating).toFixed(1)}</span><span className="text-sm text-ink-mute">· {product.reviews || 0} reviews</span></div>
            <div className="mt-6 flex items-baseline gap-3"><span className="text-4xl font-bold">{product.pricePrefix || ''}{money(product.price)}</span>{product.oldPrice && <span className="text-lg text-ink-mute line-through">{money(product.oldPrice)}</span>}</div>
            <p className="mt-6 leading-relaxed text-ink-soft">{description}</p>
            <ul className="mt-6 space-y-2.5 text-sm">{['Quality checked before dispatch', 'Secure checkout', 'Customer support available'].map((text) => <li key={text} className="flex items-center gap-2.5 text-ink-soft"><span className="flex h-5 w-5 items-center justify-center rounded-full bg-brand-50 text-brand-600"><Check className="h-3 w-3" strokeWidth={3} /></span>{text}</li>)}</ul>
            <div className="my-8 border-t border-line" />
            {productId ? <ProductActions productId={productId} maxStock={Number(product.stock) || 0} variants={product.variants || []} productPrice={product.regularPrice || product.price} productDiscountedPrice={product.discountedPrice} /> : <ProductActions variants={product.variants || []} productPrice={Number(product.price) || 0} />}
            <div className="mt-4 flex flex-wrap items-center gap-3"><CompareButton product={{ ...product, _id: productId }} /><Link href="/compare" className="text-xs font-semibold text-brand-700 hover:underline">View comparison</Link></div>
            {/* {productId && <PriceAlertForm productId={productId} currentPrice={product.price} />} */}
            <div className="mt-8 grid gap-3 rounded-2xl bg-sand p-5 text-sm sm:grid-cols-3">{[[Truck, 'Shipping', 'Options shown at checkout'], [RotateCcw, 'Returns', 'See store return policy'], [ShieldCheck, 'Secure shopping', 'Protected checkout']].map(([Icon, title, subtitle]) => <div key={title} className="flex items-center gap-3 sm:flex-col sm:items-start sm:gap-2"><Icon className="h-5 w-5 text-brand-600" /><div><p className="font-semibold">{title}</p><p className="text-xs text-ink-mute">{subtitle}</p></div></div>)}</div>
            {productDetails.length > 0 && <div className="mt-8 border-y border-line"><h3 className="py-3 text-sm font-semibold">Product details</h3><div className="divide-y divide-line">{productDetails.map(([key, value]) => <div key={key} className="flex justify-between gap-4 py-3 text-sm"><span className="text-ink-soft">{key}</span><span className="text-right font-medium">{String(value)}</span></div>)}</div></div>}
          </div>
        </div>

        {productId && <ProductQuestions productId={productId} />}
        <section id="reviews" className="mt-20">
          <div className="mb-8">
            <p className="eyebrow">Customer reviews</p>
            <h2 className="mt-2 text-3xl font-semibold">What buyers say</h2>
          </div>
          {reviews.length === 0 ? (
            <div className="card p-8 text-center text-sm text-ink-soft">No reviews yet. Customers who received this product can rate it from their order page.</div>
          ) : (
            <div className="grid gap-8 lg:grid-cols-[260px_1fr]">
              <div className="card self-start p-6">
                <p className="text-5xl font-bold">{Number(product.rating).toFixed(1)}</p>
                <div className="mt-2"><Rating value={product.rating} size="w-4 h-4" /></div>
                <p className="mt-2 text-xs text-ink-mute">Based on {product.reviews} review{product.reviews === 1 ? '' : 's'}</p>
                <div className="mt-5 space-y-2">
                  {[5, 4, 3, 2, 1].map((star) => {
                    const count = reviews.filter((item) => item.rating === star).length;
                    const share = reviews.length ? Math.round((count / reviews.length) * 100) : 0;
                    return (
                      <div key={star} className="flex items-center gap-2 text-xs text-ink-soft">
                        <span className="inline-flex w-6 items-center gap-0.5">{star}<Star size={11} className="fill-gold text-gold" /></span>
                        <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-sand"><span className="block h-full rounded-full bg-gold" style={{ width: `${share}%` }} /></span>
                        <span className="w-7 text-right">{count}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
              <ul className="space-y-4">
                {reviews.map((review) => (
                  <li key={review._id} className="card p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-3">
                        <span className="grid h-9 w-9 place-items-center rounded-full bg-brand-600 text-sm font-semibold text-white">{publicName(review.user?.name)[0]?.toUpperCase()}</span>
                        <div>
                          <p className="text-sm font-semibold">{publicName(review.user?.name)}</p>
                          <p className="text-[11px] text-ink-mute">Verified buyer · {new Date(review.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</p>
                        </div>
                      </div>
                      <Rating value={review.rating} size="w-3.5 h-3.5" />
                    </div>
                    {review.title && <p className="mt-3 text-sm font-semibold">{review.title}</p>}
                    <p className="mt-1 whitespace-pre-line text-sm leading-6 text-ink-soft">{review.comment}</p>
                    {review.sellerReply && <div className="mt-3 rounded-xl bg-sand/60 p-3"><p className="text-xs font-semibold text-brand-700">Seller response</p><p className="mt-1 whitespace-pre-line text-sm">{review.sellerReply}</p></div>}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>

        {related.length > 0 && <section className="mt-24"><div className="mb-10"><p className="eyebrow">You may also like</p><h2 className="mt-2 text-3xl font-semibold">Related products</h2></div><div className="grid grid-cols-2 gap-x-4 gap-y-10 lg:grid-cols-4 lg:gap-x-6">{related.map((item) => <ProductCard key={item.id} product={item} />)}</div></section>}
      </div>
    </>
  );
}
