'use client';
import { useState } from 'react';
import { Minus, Plus, ShoppingBag, Heart, Check } from 'lucide-react';
import { toast } from 'sonner';
import { addToCart, addToWishlist, removeFromWishlist, checkWishlist } from '@/services/api';
import { dispatchCartUpdated } from '@/store/cart-store';

const isMongoId = (value) => /^[a-f\d]{24}$/i.test(String(value || ''));

export default function ProductActions({ productId, maxStock, sizes = [] }) {
  const [size, setSize] = useState(sizes[1] ?? sizes[0] ?? null);
  const [qty, setQty] = useState(1);
  const [liked, setLiked] = useState(false);
  const [added, setAdded] = useState(false);
  const [adding, setAdding] = useState(false);

  const toggleWishlist = async () => {
    if (!isMongoId(productId)) {
      setLiked((value) => !value);
      return;
    }
    try {
      const checkResponse = await checkWishlist(productId);
      if (!checkResponse?.success) throw new Error(checkResponse?.message || 'Could not check wishlist');
      const alreadySaved = Boolean(checkResponse.data?.isInWishlist);
      if (alreadySaved) {
        const response = await removeFromWishlist(productId);
        if (!response?.success) throw new Error(response?.message || 'Could not remove from wishlist');
        setLiked(false);
        toast.success('Removed from wishlist');
      } else {
        const response = await addToWishlist({ productId });
        if (!response?.success && response?.message !== 'Product is already in your wishlist') throw new Error(response?.message || 'Could not add to wishlist');
        setLiked(true);
        toast.success(response?.message === 'Product is already in your wishlist' ? 'Already in your wishlist' : 'Added to wishlist');
      }
    } catch (error) {
      if (error.response?.status === 409) {
        setLiked(true);
        toast.info('Already in your wishlist');
      } else toast.error(error.response?.data?.message || error.message || 'Wishlist update failed');
    }
  };

  const add = async () => {
    if (!isMongoId(productId)) {
      setAdded(true);
      window.setTimeout(() => setAdded(false), 1800);
      return;
    }
    if (Number(maxStock) <= 0) return toast.error('This product is out of stock');
    if (qty > Number(maxStock)) return toast.error(`Only ${maxStock} item(s) are available`);
    setAdding(true);
    try {
      const response = await addToCart({ productId, quantity: qty, variant: size ? { size } : {} });
      if (!response?.success) throw new Error(response?.message || 'Could not add product to cart');
      setAdded(true);
      toast.success('Product added to your cart');
      dispatchCartUpdated();
      window.setTimeout(() => setAdded(false), 1800);
    } catch (error) {
      toast.error(error.response?.data?.message || error.message || 'Please login to add items to your cart');
    } finally {
      setAdding(false);
    }
  };

  return (
    <div>
      {sizes.length > 0 && <div className="mb-7"><div className="mb-3 flex items-center justify-between"><h3 className="font-sans text-sm font-semibold">Size: <span className="font-normal text-ink-soft">{size || 'Select a size'}</span></h3></div><div className="flex flex-wrap gap-2">{sizes.map((item) => <button key={item} onClick={() => setSize(item)} className={`h-12 min-w-12 rounded-xl border px-4 text-sm font-semibold transition ${size === item ? 'border-ink bg-ink text-white' : 'border-line bg-white hover:border-ink'}`}>{item}</button>)}</div></div>}
      <div className="flex flex-wrap gap-3">
        <div className="flex h-14 items-center rounded-full border border-line bg-white"><button onClick={() => setQty((value) => Math.max(1, value - 1))} aria-label="Decrease quantity" className="flex h-full w-12 items-center justify-center rounded-l-full hover:bg-sand"><Minus className="h-4 w-4" /></button><span className="w-8 text-center font-semibold">{qty}</span><button onClick={() => setQty((value) => Math.min(Number(maxStock) || value + 1, value + 1))} aria-label="Increase quantity" className="flex h-full w-12 items-center justify-center rounded-r-full hover:bg-sand"><Plus className="h-4 w-4" /></button></div>
        <button onClick={add} disabled={adding || (isMongoId(productId) && Number(maxStock) <= 0)} className={`${added ? 'bg-brand-700' : 'bg-brand-600 hover:bg-brand-700'} flex h-14 flex-1 items-center justify-center gap-2 rounded-full px-8 text-base font-semibold text-white shadow-sm transition active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60`}>{added ? <><Check className="h-5 w-5" /> Added to cart</> : <><ShoppingBag className="h-5 w-5" /> {adding ? 'Adding...' : 'Add to cart'}</>}</button>
        <button onClick={toggleWishlist} aria-label={liked ? "Remove from wishlist" : "Add to wishlist"} aria-pressed={liked} className="flex h-14 w-14 items-center justify-center rounded-full border border-line bg-white transition hover:border-ink"><Heart className={`h-5 w-5 transition ${liked ? 'fill-accent text-accent' : ''}`} /></button>
      </div>
    </div>
  );
}
