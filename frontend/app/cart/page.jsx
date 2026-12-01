'use client';
import { useState } from 'react';
import Link from 'next/link';
import { Trash2, ArrowRight, Minus, Plus, Tag, Truck, ShoppingBag, Lock } from 'lucide-react';
import PageHeader from '@/components/ui/PageHeader';
import ProductImage from '@/components/ui/ProductImage';
import { getProduct } from '@/lib/products';
import AuthGuard from '@/components/auth/AuthGuard';

const FREE_SHIPPING_AT = 50;

export default function CartPage() {
  const [items, setItems] = useState([
    { product: getProduct(1), size: 'M', qty: 1 },
    { product: getProduct(2), size: null, qty: 1 },
  ]);

  const update = (i, delta) =>
    setItems((prev) => prev.map((it, idx) => (idx === i ? { ...it, qty: Math.max(1, it.qty + delta) } : it)));
  const remove = (i) => setItems((prev) => prev.filter((_, idx) => idx !== i));

  const subtotal = items.reduce((s, it) => s + it.product.price * it.qty, 0);
  const shipping = subtotal === 0 || subtotal >= FREE_SHIPPING_AT ? 0 : 6.99;
  const tax = subtotal * 0.1;
  const total = subtotal + shipping + tax;
  const remaining = Math.max(0, FREE_SHIPPING_AT - subtotal);

  return (
    <AuthGuard>
      <PageHeader title="Shopping cart" crumbs={[{ label: 'Cart' }]} />

      <div className="container-x py-10">
        {items.length === 0 ? (
          <div className="card mx-auto max-w-lg px-8 py-16 text-center">
            <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-sand"><ShoppingBag className="h-7 w-7 text-ink-mute" /></span>
            <h2 className="mt-6 text-2xl font-semibold">Your cart is empty</h2>
            <p className="mt-2 text-ink-soft">Looks like you haven&apos;t added anything yet.</p>
            <Link href="/shop" className="btn-primary mt-8">Continue shopping</Link>
          </div>
        ) : (
          <div className="flex flex-col gap-8 lg:flex-row">
            {/* ---------- Items ---------- */}
            <div className="min-w-0 flex-grow space-y-6">
              {/* Free shipping progress */}
              <div className="card p-5">
                <p className="flex items-center gap-2 text-sm">
                  <Truck className="h-4 w-4 text-brand-600" />
                  {remaining > 0
                    ? <>Add <strong>${remaining.toFixed(2)}</strong> more to get <strong>free shipping</strong></>
                    : <strong className="text-brand-600">You&apos;ve unlocked free shipping!</strong>}
                </p>
                <div className="mt-3 h-2 overflow-hidden rounded-full bg-sand">
                  <div className="h-full rounded-full bg-brand-500 transition-all duration-500" style={{ width: `${Math.min(100, (subtotal / FREE_SHIPPING_AT) * 100)}%` }} />
                </div>
              </div>

              <div className="card divide-y divide-line px-5 sm:px-6">
                {items.map((it, i) => (
                  <div key={it.product.id} className="flex gap-4 py-6 sm:gap-6">
                    <Link href={`/product/${it.product.id}`} className="h-28 w-24 flex-shrink-0 overflow-hidden rounded-xl sm:h-32 sm:w-28">
                      <ProductImage product={it.product} iconSize="w-10 h-10" />
                    </Link>

                    <div className="flex min-w-0 flex-1 flex-col justify-between gap-3">
                      <div className="flex justify-between gap-4">
                        <div className="min-w-0">
                          <p className="text-xs uppercase tracking-wider text-ink-mute">{it.product.category}</p>
                          <h3 className="mt-0.5 font-sans text-base font-semibold">{it.product.name}</h3>
                          {it.size && <p className="mt-1 text-sm text-ink-soft">Size: {it.size}</p>}
                        </div>
                        <p className="font-bold">${(it.product.price * it.qty).toFixed(2)}</p>
                      </div>

                      <div className="flex items-center justify-between">
                        <div className="flex items-center rounded-full border border-line">
                          <button onClick={() => update(i, -1)} aria-label="Decrease quantity" className="flex h-9 w-9 items-center justify-center rounded-l-full hover:bg-sand"><Minus className="h-3.5 w-3.5" /></button>
                          <span className="w-8 text-center text-sm font-semibold">{it.qty}</span>
                          <button onClick={() => update(i, 1)} aria-label="Increase quantity" className="flex h-9 w-9 items-center justify-center rounded-r-full hover:bg-sand"><Plus className="h-3.5 w-3.5" /></button>
                        </div>
                        <button onClick={() => remove(i)} className="flex items-center gap-1.5 text-sm text-ink-mute transition hover:text-red-600">
                          <Trash2 className="h-4 w-4" /> <span className="hidden sm:inline">Remove</span>
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <Link href="/shop" className="inline-flex items-center gap-2 text-sm font-semibold text-brand-600 hover:underline">
                ← Continue shopping
              </Link>
            </div>

            {/* ---------- Summary ---------- */}
            <div className="w-full flex-shrink-0 lg:w-96">
              <div className="card sticky top-44 p-6">
                <h2 className="text-xl font-semibold">Order summary</h2>

                <div className="mt-5 flex gap-2">
                  <div className="relative flex-1">
                    <Tag className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-mute" />
                    <input className="field !py-2.5 !pl-10" placeholder="Promo code" />
                  </div>
                  <button className="btn-outline !px-5 !py-2.5">Apply</button>
                </div>

                <dl className="mt-6 space-y-3 text-sm">
                  <div className="flex justify-between"><dt className="text-ink-soft">Subtotal</dt><dd className="font-medium">${subtotal.toFixed(2)}</dd></div>
                  <div className="flex justify-between"><dt className="text-ink-soft">Shipping</dt><dd className="font-medium">{shipping === 0 ? <span className="text-brand-600">Free</span> : `$${shipping.toFixed(2)}`}</dd></div>
                  <div className="flex justify-between"><dt className="text-ink-soft">Estimated tax</dt><dd className="font-medium">${tax.toFixed(2)}</dd></div>
                </dl>

                <div className="mt-5 flex items-baseline justify-between border-t border-line pt-5">
                  <span className="font-semibold">Total</span>
                  <span className="text-3xl font-bold">${total.toFixed(2)}</span>
                </div>

                <Link href="/checkout" className="btn-primary mt-6 w-full py-4">
                  Proceed to checkout <ArrowRight className="h-4 w-4" />
                </Link>
                <p className="mt-4 flex items-center justify-center gap-1.5 text-xs text-ink-mute">
                  <Lock className="h-3 w-3" /> Secure 256-bit SSL checkout
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </AuthGuard>
  );
}
