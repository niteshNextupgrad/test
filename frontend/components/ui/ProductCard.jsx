'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Heart, ShoppingBag, Check } from 'lucide-react';
import { CompareButton } from '@/components/product/ProductEngagement';
import { toast } from 'sonner';
import ProductImage from './ProductImage';
import Rating from './Rating';
import { addToCart, addToWishlist, removeFromWishlist, checkWishlist } from '@/services/api';
import { dispatchCartUpdated } from '@/store/cart-store';

const isMongoId = (value) => /^[a-f\d]{24}$/i.test(String(value || ''));
const money = (value) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(Number(value) || 0);

export default function ProductCard({ product }) {
  const [liked, setLiked] = useState(false);
  const [added, setAdded] = useState(false);
  const [adding, setAdding] = useState(false);
  
  const productId = product._id || product.id;
  
  const discount = product.oldPrice && product.oldPrice > product.price
    ? Math.round(((product.oldPrice - product.price) / product.oldPrice) * 100)
    : null;

  const handleWishlist = async () => {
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

  const handleAdd = async (event) => {
    event.preventDefault();
    event.stopPropagation();
    if (!isMongoId(productId)) {
      toast.error('This sample product is not connected to the cart yet.');
      return;
    }
    if (product.hasVariants || product.variants?.length || product.sizes?.length) {
      window.location.assign(`/product/${productId}`);
      return;
    }
    if (Number(product.stock) <= 0 || product.isAvailable === false) {
      toast.error('This product is currently out of stock.');
      return;
    }
    setAdding(true);
    try {
      const response = await addToCart({ productId, quantity: 1 });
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
    <article className="group relative flex h-full flex-col">
      <div className="relative aspect-[4/5] overflow-hidden rounded-2xl bg-sand">
        <Link href={`/product/${productId}`} className="absolute inset-0 block">
          <ProductImage product={product} />
        </Link>
        <div className="pointer-events-none absolute left-3 top-3 z-10 flex flex-col gap-1.5">
          {discount && <span className="rounded-full bg-accent px-2.5 py-1 text-[11px] font-bold text-white">-{discount}%</span>}
          {product.badge && product.badge !== 'Sale' && <span className="rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-semibold text-ink backdrop-blur">{product.badge}</span>}
          {product.stock === 0 && <span className="rounded-full bg-gray-900/90 px-2.5 py-1 text-[11px] font-semibold text-white">Out of stock</span>}
        </div>
        <button onClick={handleAdd} disabled={adding || product.stock === 0} className={`absolute inset-x-3 bottom-3 z-20 flex translate-y-3 items-center justify-center gap-2 rounded-full py-2.5 text-sm font-semibold opacity-0 shadow-lg transition duration-300 group-hover:translate-y-0 group-hover:opacity-100 focus-visible:translate-y-0 focus-visible:opacity-100 max-md:translate-y-0 max-md:opacity-100 disabled:cursor-not-allowed disabled:opacity-60 ${added ? 'bg-brand-600 text-white' : 'bg-white text-ink hover:bg-ink hover:text-white'}`}>
          {added ? <><Check className="h-4 w-4" /> Added</> : <><ShoppingBag className="h-4 w-4" /> {adding ? 'Adding...' : 'Quick add'}</>}
        </button>
        <button onClick={handleWishlist} aria-label={liked ? "Remove from wishlist" : "Add to wishlist"} aria-pressed={liked} className="absolute right-3 top-3 z-20 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 shadow-sm backdrop-blur transition hover:scale-110">
          <Heart className={`h-4 w-4 transition ${liked ? 'fill-accent text-accent' : 'text-ink'}`} />
        </button>
      </div>

      <div className="mt-3 flex flex-1 flex-col gap-1">
        <p className="truncate text-[10px] font-medium uppercase tracking-wider text-ink-mute sm:text-xs">
          {product.category?.name || product.category || 'Uncategorized'}
        </p>
        
        {/* Removed min-h completely so the title takes up only as much space as it needs */}
        <Link 
          href={`/product/${productId}`} 
          className="line-clamp-2 block font-semibold leading-snug text-ink transition hover:text-brand-600"
        >
          {product.name}
        </Link>
        
        <Rating value={Number(product.rating) || 0} reviews={product.reviews} />
        
        {/* mt-auto pushes the price to the bottom so prices always align, regardless of title length */}
        <div className="mt-auto flex flex-wrap items-baseline gap-1.5 pt-2 sm:gap-2">
          <span className="text-[15px] font-bold sm:text-base">
            {product.pricePrefix || ''}{money(product.price)}
          </span>
          {product.oldPrice && (
            <span className="text-[11px] text-ink-mute line-through sm:text-xs">
              {money(product.oldPrice)}
            </span>
          )}
        </div>
        <div className="mt-2"><CompareButton product={{ ...product, _id: productId }} /></div>
      </div>
    </article>
  );
}