import { notFound } from 'next/navigation';
import { Truck, ShieldCheck, RotateCcw, Check } from 'lucide-react';
import PageHeader from '@/components/ui/PageHeader';
import ProductImage from '@/components/ui/ProductImage';
import ProductCard from '@/components/ui/ProductCard';
import ProductActions from '@/components/ui/ProductActions';
import Rating from '@/components/ui/Rating';

const API_URL = process.env.NEXT_PUBLIC_API_URL;
const isMongoId = (value) => /^[a-f\d]{24}$/i.test(String(value || ''));
const money = (value) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(Number(value) || 0);

function mapProduct(product) {
  const discounted = product.discountedPrice != null && Number(product.discountedPrice) < Number(product.price);
  return {
    ...product,
    id: product._id,
    category: product.category?.name || 'Uncategorized',
    price: Number(discounted ? product.discountedPrice : product.price) || 0,
    oldPrice: discounted ? Number(product.price) : null,
    rating: Number(product.ratingsAverage) || 0,
    reviews: Number(product.ratingsCount) || 0,
    image: product.images?.[0] || '',
    tone: 'from-[#e9e4dc] to-[#c8c0b3]',
    icon: 'bag',
    sizes: [...new Set((product.variants || []).map((item) => item.size).filter(Boolean))],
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

export default async function ProductDetailsPage({ params }) {
  const { id } = await params;
  let product;
  let related = [];
  let productId = null;

  if (isMongoId(id)) {
    const rawProduct = await fetchProduct(id).catch(() => null);
    if (!rawProduct) notFound();
    product = mapProduct(rawProduct);
    productId = rawProduct._id;
    related = await fetchRelated(rawProduct.category?._id, rawProduct._id);
  } else {
    notFound();
  }

  const discount = product.oldPrice ? Math.round(((product.oldPrice - product.price) / product.oldPrice) * 100) : null;
  const description = product.description || 'Experience the quality of this carefully selected product.';

  return (
    <>
      <PageHeader title={product.name} crumbs={[{ label: 'Shop', href: '/shop' }, { label: product.category }]} />
      <div className="container-x py-12">
        <div className="grid gap-10 lg:grid-cols-2 lg:gap-16">
          <div className="lg:sticky lg:top-40 lg:self-start">
            <div className="group relative aspect-square overflow-hidden rounded-3xl bg-sand">
              <ProductImage product={product} iconSize="w-32 h-32" />
              {discount && <span className="absolute left-5 top-5 rounded-full bg-accent px-3.5 py-1.5 text-xs font-bold text-white">-{discount}% OFF</span>}
            </div>
            {product.images?.length > 1 && <div className="mt-4 grid grid-cols-4 gap-3">{product.images.slice(0, 4).map((image, index) => <div key={`${image}-${index}`} className="aspect-square overflow-hidden rounded-xl border-2 border-line"><img src={image} alt={`${product.name} ${index + 1}`} className="h-full w-full object-cover" /></div>)}</div>}
          </div>

          <div>
            <p className="eyebrow">{product.category}</p>
            <h2 className="mt-2 text-3xl font-semibold md:text-4xl">{product.name}</h2>
            <div className="mt-4 flex items-center gap-3"><Rating value={product.rating} size="w-4 h-4" /><span className="text-sm font-medium">{Number(product.rating).toFixed(1)}</span><span className="text-sm text-ink-mute">· {product.reviews || 0} reviews</span></div>
            <div className="mt-6 flex items-baseline gap-3"><span className="text-4xl font-bold">{money(product.price)}</span>{product.oldPrice && <span className="text-lg text-ink-mute line-through">{money(product.oldPrice)}</span>}</div>
            <p className="mt-6 leading-relaxed text-ink-soft">{description}</p>
            <ul className="mt-6 space-y-2.5 text-sm">{['Quality checked before dispatch', 'Secure checkout', 'Customer support available'].map((text) => <li key={text} className="flex items-center gap-2.5 text-ink-soft"><span className="flex h-5 w-5 items-center justify-center rounded-full bg-brand-50 text-brand-600"><Check className="h-3 w-3" strokeWidth={3} /></span>{text}</li>)}</ul>
            <div className="my-8 border-t border-line" />
            {productId ? <ProductActions productId={productId} maxStock={Number(product.stock) || 0} sizes={product.sizes || []} /> : <ProductActions sizes={product.sizes || []} />}
            <div className="mt-8 grid gap-3 rounded-2xl bg-sand p-5 text-sm sm:grid-cols-3">{[[Truck, 'Shipping', 'Options shown at checkout'], [RotateCcw, 'Returns', 'See store return policy'], [ShieldCheck, 'Secure shopping', 'Protected checkout']].map(([Icon, title, subtitle]) => <div key={title} className="flex items-center gap-3 sm:flex-col sm:items-start sm:gap-2"><Icon className="h-5 w-5 text-brand-600" /><div><p className="font-semibold">{title}</p><p className="text-xs text-ink-mute">{subtitle}</p></div></div>)}</div>
            {product.specifications?.length > 0 && <div className="mt-8 divide-y divide-line border-y border-line">{product.specifications.map((item, index) => <div key={`${item.key}-${index}`} className="flex justify-between gap-4 py-3 text-sm"><span className="text-ink-soft">{item.key}</span><span className="font-medium">{item.value}</span></div>)}</div>}
          </div>
        </div>

        {related.length > 0 && <section className="mt-24"><div className="mb-10"><p className="eyebrow">You may also like</p><h2 className="mt-2 text-3xl font-semibold">Related products</h2></div><div className="grid grid-cols-2 gap-x-4 gap-y-10 lg:grid-cols-4 lg:gap-x-6">{related.map((item) => <ProductCard key={item.id} product={item} />)}</div></section>}
      </div>
    </>
  );
}
