'use client';
import { useState } from 'react';
import Link from 'next/link';
import { Heart, ShoppingBag, Check } from 'lucide-react';
import ProductImage from './ProductImage';
import Rating from './Rating';

export default function ProductCard({ product }) {
  const [liked, setLiked] = useState(false);
  const [added, setAdded] = useState(false);

  const discount = product.oldPrice
    ? Math.round(((product.oldPrice - product.price) / product.oldPrice) * 100)
    : null;

  const handleAdd = (e) => {
    e.preventDefault();
    setAdded(true);
    setTimeout(() => setAdded(false), 1800);
  };

  return (
    <article className="group relative flex flex-col">
      <Link href={`/product/${product.id}`} className="relative block aspect-[4/5] overflow-hidden rounded-2xl bg-sand">
        <ProductImage product={product} />

        {/* Badges */}
        <div className="absolute left-3 top-3 flex flex-col gap-1.5">
          {discount && (
            <span className="rounded-full bg-accent px-2.5 py-1 text-[11px] font-bold text-white">-{discount}%</span>
          )}
          {product.badge && product.badge !== 'Sale' && (
            <span className="rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-semibold text-ink backdrop-blur">
              {product.badge}
            </span>
          )}
        </div>

        {/* Quick add */}
        <button
          onClick={handleAdd}
          className={`absolute inset-x-3 bottom-3 flex translate-y-3 items-center justify-center gap-2 rounded-full py-2.5 text-sm font-semibold opacity-0 shadow-lg transition duration-300 group-hover:translate-y-0 group-hover:opacity-100 focus-visible:translate-y-0 focus-visible:opacity-100 max-md:translate-y-0 max-md:opacity-100 ${
            added ? 'bg-brand-600 text-white' : 'bg-white text-ink hover:bg-ink hover:text-white'
          }`}
        >
          {added ? <><Check className="h-4 w-4" /> Added</> : <><ShoppingBag className="h-4 w-4" /> Quick add</>}
        </button>
      </Link>

      {/* Wishlist */}
      <button
        onClick={() => setLiked(!liked)}
        aria-label="Add to wishlist"
        aria-pressed={liked}
        className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 shadow-sm backdrop-blur transition hover:scale-110"
      >
        <Heart className={`h-4 w-4 transition ${liked ? 'fill-accent text-accent' : 'text-ink'}`} />
      </button>

      <div className="mt-4 flex flex-1 flex-col gap-1.5">
        <p className="text-xs font-medium uppercase tracking-wider text-ink-mute">{product.category}</p>
        <Link href={`/product/${product.id}`} className="font-semibold leading-snug text-ink transition hover:text-brand-600">
          {product.name}
        </Link>
        <Rating value={product.rating} reviews={product.reviews} />
        <div className="mt-1 flex items-baseline gap-2">
          <span className="text-base font-bold">${product.price.toFixed(2)}</span>
          {product.oldPrice && (
            <span className="text-sm text-ink-mute line-through">${product.oldPrice.toFixed(2)}</span>
          )}
        </div>
      </div>
    </article>
  );
}
