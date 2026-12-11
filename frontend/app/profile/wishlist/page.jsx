'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Heart, X, ShoppingBag, ArrowRight, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import PageHeader from '@/components/ui/PageHeader';
import ProductImage from '@/components/ui/ProductImage';
import Rating from '@/components/ui/Rating';
import AccountSidebar from '@/components/ui/AccountSidebar';
import { PriceAlertForm } from '@/components/product/ProductEngagement';
import { getWishlist, addToCart, removeFromWishlist } from '@/services/api';
import { dispatchCartUpdated } from '@/store/cart-store';

const money = (value) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(Number(value) || 0);
function mapWishlistProduct(item) {
  const product = item.productId;
  if (!product || typeof product !== 'object') return null;
  const discounted = product.discountedPrice != null && Number(product.discountedPrice) < Number(product.price);
  return { id: product._id, name: product.name, category: product.brand || 'Product', price: Number(discounted ? product.discountedPrice : product.price) || 0, oldPrice: discounted ? Number(product.price) : null, rating: Number(product.ratingsAverage) || 0, reviews: Number(product.ratingsCount) || 0, image: product.images?.[0] || '', tone: 'from-[#e9e4dc] to-[#c8c0b3]', icon: 'bag', stock: Number(product.stock) || 0, isAvailable: product.isAvailable !== false, sizes: [...new Set((product.variants || []).map((item) => item.size).filter(Boolean))] };
}

export default function WishlistPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState('');
  const [error, setError] = useState('');

  const loadWishlist = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const response = await getWishlist();
      if (!response?.success) throw new Error(response?.message || 'Could not load wishlist');
      setItems((response.data?.items || []).map(mapWishlistProduct).filter(Boolean));
    } catch (err) { setError(err.response?.data?.message || err.message || 'Unable to load wishlist'); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { loadWishlist(); }, [loadWishlist]);

  const remove = async (productId) => {
    setBusyId(productId);
    try {
      const response = await removeFromWishlist(productId);
      if (!response?.success) throw new Error(response?.message || 'Could not remove product');
      setItems((current) => current.filter((product) => product.id !== productId));
      toast.success('Removed from wishlist');
    } catch (err) { toast.error(err.response?.data?.message || err.message || 'Could not remove item'); }
    finally { setBusyId(''); }
  };

  const moveToCart = async (product) => {
    if (product.sizes?.length) { window.location.assign(`/product/${product.id}`); return; }
    if (product.stock <= 0 || product.isAvailable === false) return toast.error('This product is currently unavailable');
    setBusyId(product.id);
    try {
      const response = await addToCart({ productId: product.id, quantity: 1 });
      if (!response?.success) throw new Error(response?.message || 'Could not add product to cart');
      await removeFromWishlist(product.id);
      setItems((current) => current.filter((item) => item.id !== product.id));
      toast.success('Product moved to cart');
      dispatchCartUpdated();
    } catch (err) { toast.error(err.response?.data?.message || err.message || 'Could not move product to cart'); }
    finally { setBusyId(''); }
  };

  return (
    <>
      <PageHeader title="My wishlist" subtitle="Items you have saved for later. Add them to your cart whenever you are ready." crumbs={[{ label: 'Account', href: '/profile' }, { label: 'Wishlist' }]} />
      <div className="container-x min-h-[50vh] py-10"><div className="flex flex-col gap-8 md:flex-row"><AccountSidebar active="/profile/wishlist" />
        <div className="min-w-0 flex-grow">
          {loading ? <div className="card p-10 text-center text-sm text-ink-soft">Loading your wishlist...</div> : error ? <div className="card flex flex-col items-center gap-4 p-10 text-center"><p className="text-sm text-red-600">{error}</p><button onClick={loadWishlist} className="btn-outline"><RefreshCw className="h-4 w-4" /> Try again</button></div> : items.length === 0 ? <div className="card mx-auto max-w-lg px-8 py-16 text-center"><span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-accent-soft"><Heart className="h-7 w-7 text-accent" /></span><h2 className="mt-6 text-2xl font-semibold">Your wishlist is empty</h2><p className="mt-2 text-ink-soft">Tap the heart on any product to save it here.</p><Link href="/shop" className="btn-primary mt-8">Continue shopping <ArrowRight className="h-4 w-4" /></Link></div> : (
            <><div className="mb-6 flex items-center justify-between border-b border-line pb-5"><p className="flex items-center gap-2 text-sm text-ink-soft"><Heart className="h-4 w-4 fill-accent text-accent" /><strong className="text-ink">{items.length}</strong> saved {items.length === 1 ? 'item' : 'items'}</p></div>
              <div className="grid grid-cols-2 gap-x-4 gap-y-10 lg:grid-cols-3 xl:grid-cols-4 lg:gap-x-6">
                {items.map((product) => (
                  <article key={product.id} className="group relative flex flex-col">
                    <Link href={`/product/${product.id}`} className="relative block aspect-[4/5] overflow-hidden rounded-2xl bg-sand"><ProductImage product={product} />{product.oldPrice && <span className="absolute left-3 top-3 rounded-full bg-accent px-2.5 py-1 text-[11px] font-bold text-white">-{Math.round(((product.oldPrice - product.price) / product.oldPrice) * 100)}%</span>}</Link><button disabled={busyId === product.id} onClick={() => remove(product.id)} aria-label={`Remove ${product.name} from wishlist`} className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-ink-soft shadow-sm backdrop-blur transition hover:bg-red-50 hover:text-red-600 disabled:opacity-50"><X className="h-4 w-4" /></button><div className="mt-4 flex flex-1 flex-col gap-1.5"><p className="text-xs font-medium uppercase tracking-wider text-ink-mute">{product.category}</p><Link href={`/product/${product.id}`} className="font-semibold leading-snug transition hover:text-brand-600">{product.name}</Link><Rating value={product.rating} reviews={product.reviews} /><div className="mb-3 mt-1 flex items-baseline gap-2"><span className="font-bold">{money(product.price)}</span>{product.oldPrice && <span className="text-sm text-ink-mute line-through">{money(product.oldPrice)}</span>}</div><button disabled={busyId === product.id || product.stock <= 0} onClick={() => moveToCart(product)} className="btn-outline mt-auto w-full !py-2.5 disabled:cursor-not-allowed disabled:opacity-50"><ShoppingBag className="h-4 w-4" />Add to cart</button>
                      <details className="mt-2">
                        <summary className="cursor-pointer text-center text-xs font-semibold text-brand-700">Notify me when price drops</summary>
                        <PriceAlertForm productId={product.id} currentPrice={product.price} />
                      </details>
                    </div>
                  </article>
                )
                )}
              </div>
            </>
          )}
        </div>
      </div></div>
    </>
  );
}
