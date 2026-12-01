import { Truck, ShieldCheck, RotateCcw, Check } from 'lucide-react';
import PageHeader from '@/components/ui/PageHeader';
import ProductImage from '@/components/ui/ProductImage';
import ProductCard from '@/components/ui/ProductCard';
import ProductActions from '@/components/ui/ProductActions';
import Rating from '@/components/ui/Rating';
import { getProduct, products } from '@/lib/products';

export default async function ProductDetailsPage({ params }) {
  const { id } = await params;
  const product = getProduct(id);
  const discount = product.oldPrice ? Math.round(((product.oldPrice - product.price) / product.oldPrice) * 100) : null;
  const related = products.filter((p) => p.id !== product.id).slice(0, 4);

  return (
    <>
      <PageHeader
        title={product.name}
        crumbs={[{ label: 'Shop', href: '/shop' }, { label: product.category }]}
      />

      <div className="container-x py-12">
        <div className="grid gap-10 lg:grid-cols-2 lg:gap-16">
          {/* ---------- Gallery ---------- */}
          <div className="lg:sticky lg:top-40 lg:self-start">
            <div className="group relative aspect-square overflow-hidden rounded-3xl">
              <ProductImage product={product} iconSize="w-32 h-32" />
              {discount && (
                <span className="absolute left-5 top-5 rounded-full bg-accent px-3.5 py-1.5 text-xs font-bold text-white">-{discount}% OFF</span>
              )}
            </div>
            <div className="mt-4 grid grid-cols-4 gap-3">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className={`aspect-square overflow-hidden rounded-xl border-2 ${i === 0 ? 'border-ink' : 'border-transparent opacity-70'}`}>
                  <ProductImage product={product} iconSize="w-8 h-8" />
                </div>
              ))}
            </div>
          </div>

          {/* ---------- Info ---------- */}
          <div>
            <p className="eyebrow">{product.category}</p>
            <h2 className="mt-2 text-3xl font-semibold md:text-4xl">{product.name}</h2>

            <div className="mt-4 flex items-center gap-3">
              <Rating value={product.rating} size="w-4 h-4" />
              <span className="text-sm font-medium">{product.rating}</span>
              <span className="text-sm text-ink-mute">· {product.reviews} reviews</span>
            </div>

            <div className="mt-6 flex items-baseline gap-3">
              <span className="text-4xl font-bold">${product.price.toFixed(2)}</span>
              {product.oldPrice && <span className="text-lg text-ink-mute line-through">${product.oldPrice.toFixed(2)}</span>}
            </div>

            <p className="mt-6 leading-relaxed text-ink-soft">
              Experience the ultimate quality with this premium piece. Crafted from carefully sourced materials, it is designed to last and to elevate your everyday lifestyle.
            </p>

            <ul className="mt-6 space-y-2.5 text-sm">
              {['Premium materials, ethically sourced', 'Designed for everyday durability', 'Ships within 24 hours'].map((t) => (
                <li key={t} className="flex items-center gap-2.5 text-ink-soft">
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-brand-50 text-brand-600"><Check className="h-3 w-3" strokeWidth={3} /></span>
                  {t}
                </li>
              ))}
            </ul>

            <div className="my-8 border-t border-line" />

            <ProductActions sizes={product.sizes} />

            {/* Trust badges */}
            <div className="mt-8 grid gap-3 rounded-2xl bg-sand p-5 text-sm sm:grid-cols-3">
              {[
                [Truck, 'Free shipping', 'Orders over $50'],
                [RotateCcw, '30-day returns', 'No questions asked'],
                [ShieldCheck, '2-year warranty', 'Included'],
              ].map(([Icon, t, s]) => (
                <div key={t} className="flex items-center gap-3 sm:flex-col sm:items-start sm:gap-2">
                  <Icon className="h-5 w-5 text-brand-600" />
                  <div>
                    <p className="font-semibold">{t}</p>
                    <p className="text-xs text-ink-mute">{s}</p>
                  </div>
                </div>
              ))}
            </div>

            {/* Details accordions */}
            <div className="mt-8 divide-y divide-line border-y border-line">
              {[
                ['Product details', 'Thoughtfully designed with a focus on comfort, function and longevity. Every piece goes through multiple quality checks before it reaches you.'],
                ['Shipping & returns', 'Free standard shipping on orders over $50. Delivered in 2 to 5 business days. Return within 30 days for a full refund.'],
              ].map(([t, body]) => (
                <details key={t} className="group py-5">
                  <summary className="flex cursor-pointer list-none items-center justify-between font-semibold">
                    {t}
                    <span className="text-xl leading-none transition group-open:rotate-45">+</span>
                  </summary>
                  <p className="mt-3 text-sm leading-relaxed text-ink-soft">{body}</p>
                </details>
              ))}
            </div>
          </div>
        </div>

        {/* ---------- Related ---------- */}
        <section className="mt-24">
          <div className="mb-10">
            <p className="eyebrow">You may also like</p>
            <h2 className="mt-2 text-3xl font-semibold">Complete the look</h2>
          </div>
          <div className="grid grid-cols-2 gap-x-4 gap-y-10 lg:grid-cols-4 lg:gap-x-6">
            {related.map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
        </section>
      </div>
    </>
  );
}
