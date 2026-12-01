'use client';
import { useState } from 'react';
import { Minus, Plus, ShoppingBag, Heart, Check } from 'lucide-react';

export default function ProductActions({ sizes = [] }) {
  const [size, setSize] = useState(sizes[1] ?? null);
  const [qty, setQty] = useState(1);
  const [liked, setLiked] = useState(false);
  const [added, setAdded] = useState(false);

  const add = () => {
    setAdded(true);
    setTimeout(() => setAdded(false), 2000);
  };

  return (
    <div>
      {sizes.length > 0 && (
        <div className="mb-7">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="font-sans text-sm font-semibold">Size: <span className="font-normal text-ink-soft">{size}</span></h3>
            <button className="text-xs font-medium text-ink-soft underline underline-offset-4 hover:text-ink">Size guide</button>
          </div>
          <div className="flex flex-wrap gap-2">
            {sizes.map((s) => (
              <button
                key={s}
                onClick={() => setSize(s)}
                className={`h-12 min-w-12 rounded-xl border px-4 text-sm font-semibold transition ${
                  size === s ? 'border-ink bg-ink text-white' : 'border-line bg-white hover:border-ink'
                }`}
              >
                {s}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="flex flex-wrap gap-3">
        <div className="flex h-14 items-center rounded-full border border-line bg-white">
          <button onClick={() => setQty(Math.max(1, qty - 1))} aria-label="Decrease quantity" className="flex h-full w-12 items-center justify-center rounded-l-full hover:bg-sand"><Minus className="h-4 w-4" /></button>
          <span className="w-8 text-center font-semibold">{qty}</span>
          <button onClick={() => setQty(qty + 1)} aria-label="Increase quantity" className="flex h-full w-12 items-center justify-center rounded-r-full hover:bg-sand"><Plus className="h-4 w-4" /></button>
        </div>

        <button onClick={add} className={`${added ? 'bg-brand-700' : 'bg-brand-600 hover:bg-brand-700'} flex h-14 flex-1 items-center justify-center gap-2 rounded-full px-8 text-base font-semibold text-white shadow-sm transition active:scale-[0.98]`}>
          {added ? <><Check className="h-5 w-5" /> Added to cart</> : <><ShoppingBag className="h-5 w-5" /> Add to cart</>}
        </button>

        <button
          onClick={() => setLiked(!liked)}
          aria-label="Add to wishlist"
          aria-pressed={liked}
          className="flex h-14 w-14 items-center justify-center rounded-full border border-line bg-white transition hover:border-ink"
        >
          <Heart className={`h-5 w-5 transition ${liked ? 'fill-accent text-accent' : ''}`} />
        </button>
      </div>
    </div>
  );
}
