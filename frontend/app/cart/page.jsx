'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Trash2, ArrowRight, Minus, Plus, Tag, Truck, ShoppingBag, Lock, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import PageHeader from '@/components/ui/PageHeader';
import ProductImage from '@/components/ui/ProductImage';
import AuthGuard from '@/components/auth/AuthGuard';
import { getCart, updateCartItem, removeFromCart } from '@/services/api';
import { dispatchCartUpdated } from '@/store/cart-store';

const FREE_SHIPPING_AT = 500;
const SHIPPING_FEE = 99;
const money = (value) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(Number(value) || 0);

function mapCartItem(item) {
  const product = item.productId;
  if (!product || typeof product !== 'object') return null;
  const variantPrice = Number(item.variant?.price);
  const regularPrice = Number.isFinite(variantPrice) && variantPrice > 0 ? variantPrice : Number(product.price);
  const variantDiscount = Number(item.variant?.discountedPrice);
  const baseDiscountApplies = item.variant?.price == null || regularPrice === Number(product.price);
  const salePrice = Number.isFinite(variantDiscount) && variantDiscount > 0 && variantDiscount < regularPrice
    ? variantDiscount
    : baseDiscountApplies && Number(product.discountedPrice) > 0 && Number(product.discountedPrice) < regularPrice ? Number(product.discountedPrice) : regularPrice;
  const discounted = salePrice < regularPrice;
  return {
    productId: product._id,
    cartItemId: item._id || product._id,
    variant: item.variant || {},
    qty: Number(item.quantity) || 1,
    product: {
      id: product._id,
      name: product.name,
      category: product.category?.name || product.brand || 'Product',
      price: Number(salePrice) || 0,
      oldPrice: discounted ? regularPrice : null,
      image: item.variant?.images?.[0] || product.images?.[0] || '',
      tone: 'from-[#e9e4dc] to-[#c8c0b3]',
      icon: 'bag',
      stock: Number(item.variant?.stock ?? product.stock) || 0,
    },
  };
}

export default function CartPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState('');
  const [error, setError] = useState('');

  const loadCart = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await getCart();
      if (!response?.success) throw new Error(response?.message || 'Could not load your cart');
      setItems((response.data?.items || []).map(mapCartItem).filter(Boolean));
      dispatchCartUpdated();
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Unable to load your cart');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadCart(); }, [loadCart]);

  const subtotal = useMemo(() => items.reduce((sum, item) => sum + item.product.price * item.qty, 0), [items]);
  const shipping = subtotal === 0 || subtotal >= FREE_SHIPPING_AT ? 0 : SHIPPING_FEE;
  const remaining = Math.max(0, FREE_SHIPPING_AT - subtotal);

  const update = async (item, delta) => {
    const quantity = Math.max(1, item.qty + delta);
    if (delta > 0 && item.product.stock > 0 && quantity > item.product.stock) return toast.error(`Only ${item.product.stock} item(s) are available`);
    setBusyId(item.cartItemId);
    try {
      const response = await updateCartItem(item.cartItemId, { quantity });
      if (!response?.success) throw new Error(response?.message || 'Could not update quantity');
      await loadCart();
    } catch (err) { toast.error(err.response?.data?.message || err.message || 'Quantity update failed'); }
    finally { setBusyId(''); }
  };

  const remove = async (item) => {
    setBusyId(item.cartItemId);
    try {
      const response = await removeFromCart(item.cartItemId);
      if (!response?.success) throw new Error(response?.message || 'Could not remove item');
      toast.success('Item removed from cart');
      await loadCart();
    } catch (err) { toast.error(err.response?.data?.message || err.message || 'Could not remove item'); }
    finally { setBusyId(''); }
  };

  return (
    <AuthGuard>
      <PageHeader title="Shopping cart" crumbs={[{ label: 'Cart' }]} />
      <div className="container-x py-10">
        {loading ? <div className="card p-10 text-center text-sm text-ink-soft">Loading your cart...</div> : error ? <div className="card flex flex-col items-center gap-4 p-10 text-center"><p className="text-sm text-red-600">{error}</p><button onClick={loadCart} className="btn-outline"><RefreshCw className="h-4 w-4" /> Try again</button></div> : items.length === 0 ? (
          <div className="card mx-auto max-w-lg px-8 py-16 text-center"><span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-sand"><ShoppingBag className="h-7 w-7 text-ink-mute" /></span><h2 className="mt-6 text-2xl font-semibold">Your cart is empty</h2><p className="mt-2 text-ink-soft">Looks like you haven&apos;t added anything yet.</p><Link href="/shop" className="btn-primary mt-8">Continue shopping</Link></div>
        ) : (
          <div className="flex flex-col gap-8 lg:flex-row">
            <div className="min-w-0 flex-grow space-y-6">
              <div className="card p-5"><p className="flex items-center gap-2 text-sm"><Truck className="h-4 w-4 text-brand-600" />{remaining > 0 ? <>Add <strong>{money(remaining)}</strong> more to get <strong>free shipping</strong></> : <strong className="text-brand-600">You&apos;ve unlocked free shipping!</strong>}</p><div className="mt-3 h-2 overflow-hidden rounded-full bg-sand"><div className="h-full rounded-full bg-brand-500 transition-all duration-500" style={{ width: `${Math.min(100, (subtotal / FREE_SHIPPING_AT) * 100)}%` }} /></div></div>
              <div className="card divide-y divide-line px-5 sm:px-6">
                {items.map((item) => <div key={item.cartItemId} className="flex gap-4 py-6 sm:gap-6"><Link href={`/product/${item.productId}`} className="h-28 w-24 flex-shrink-0 overflow-hidden rounded-xl sm:h-32 sm:w-28"><ProductImage product={item.product} iconSize="w-10 h-10" /></Link><div className="flex min-w-0 flex-1 flex-col justify-between gap-3"><div className="flex justify-between gap-4"><div className="min-w-0"><p className="text-xs uppercase tracking-wider text-ink-mute">{item.product.category}</p><h3 className="mt-0.5 font-sans text-base font-semibold">{item.product.name}</h3>{item.variant?.size && <p className="text-xs text-ink-mute">Size: {item.variant.size}</p>}{item.variant?.color && <p className="text-xs text-ink-mute">Color: {item.variant.color}</p>}{item.variant?.material && <p className="text-xs text-ink-mute">Material: {item.variant.material}</p>}{item.variant?.unit && <p className="text-xs text-ink-mute">Option: {item.variant.value} {item.variant.unit}</p>}</div><div className="text-right"><p className="font-bold">{money(item.product.price * item.qty)}</p>{item.product.oldPrice && <p className="text-xs text-ink-mute line-through">{money(item.product.oldPrice * item.qty)}</p>}</div></div><div className="flex items-center justify-between"><div className="flex items-center rounded-full border border-line"><button disabled={busyId === item.cartItemId || item.qty <= 1} onClick={() => update(item, -1)} aria-label="Decrease quantity" className="flex h-9 w-9 items-center justify-center rounded-l-full hover:bg-sand disabled:opacity-40"><Minus className="h-3.5 w-3.5" /></button><span className="w-8 text-center text-sm font-semibold">{item.qty}</span><button disabled={busyId === item.cartItemId || item.qty >= item.product.stock} onClick={() => update(item, 1)} aria-label="Increase quantity" className="flex h-9 w-9 items-center justify-center rounded-r-full hover:bg-sand disabled:opacity-40"><Plus className="h-3.5 w-3.5" /></button></div><button disabled={busyId === item.cartItemId} onClick={() => remove(item)} className="flex items-center gap-1.5 text-sm text-ink-mute transition hover:text-red-600 disabled:opacity-40"><Trash2 className="h-4 w-4" /><span className="hidden sm:inline">Remove</span></button></div></div></div>)}
              </div>
              <Link href="/shop" className="inline-flex items-center gap-2 text-sm font-semibold text-brand-600 hover:underline">← Continue shopping</Link>
            </div>
            <div className="w-full flex-shrink-0 lg:w-96"><div className="card sticky top-44 p-6"><h2 className="text-xl font-semibold">Order summary</h2><div className="mt-5 flex gap-2"><div className="relative flex-1"><Tag className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-mute" /><input disabled className="field !py-2.5 !pl-10" placeholder="Promo codes will be available at checkout" /></div></div><dl className="mt-6 space-y-3 text-sm"><div className="flex justify-between"><dt className="text-ink-soft">Subtotal</dt><dd className="font-medium">{money(subtotal)}</dd></div><div className="flex justify-between"><dt className="text-ink-soft">Shipping</dt><dd className="font-medium">{shipping === 0 ? <span className="text-brand-600">Free</span> : money(shipping)}</dd></div><div className="flex justify-between"><dt className="text-ink-soft">Tax</dt><dd className="font-medium text-ink-mute">Not charged</dd></div></dl><div className="mt-5 flex items-baseline justify-between border-t border-line pt-5"><span className="font-semibold">Estimated total</span><span className="text-3xl font-bold">{money(subtotal + shipping)}</span></div><Link href="/checkout" className="btn-primary mt-6 w-full py-4">Proceed to checkout <ArrowRight className="h-4 w-4" /></Link><p className="mt-4 flex items-center justify-center gap-1.5 text-xs text-ink-mute"><Lock className="h-3 w-3" /> Secure checkout</p></div></div>
          </div>
        )}
      </div>
    </AuthGuard>
  );
}
