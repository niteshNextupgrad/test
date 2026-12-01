'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Heart, X, ShoppingBag, Check, ArrowRight } from 'lucide-react';
import PageHeader from '@/components/ui/PageHeader';
import ProductImage from '@/components/ui/ProductImage';
import Rating from '@/components/ui/Rating';
import { getProduct } from '@/lib/products';
import AccountSidebar from '@/components/ui/AccountSidebar';

export default function WishlistPage() {
    // Static mock data. Replace with your saved items later.
    const [items, setItems] = useState([1, 2, 3].map((id) => getProduct(id)));
    const [added, setAdded] = useState([]);

    const remove = (id) => setItems((prev) => prev.filter((p) => p.id !== id));

    const addToCart = (id) => {
        setAdded((a) => [...a, id]);
        setTimeout(() => setAdded((a) => a.filter((x) => x !== id)), 1800);
    };

   
return (
    <>
        <PageHeader
            title="My wishlist"
            subtitle="Items you've saved for later. Add them to your cart whenever you're ready."
            crumbs={[
                { label: "Account", href: "/profile" },
                { label: "Wishlist" },
            ]}
        />

        <div className="container-x min-h-[50vh] py-10">
            <div className="flex flex-col gap-8 md:flex-row">
                <AccountSidebar active="/profile/wishlist" />

                {items.length === 0 ? (
                    <div className="card mx-auto max-w-lg px-8 py-16 text-center">
                        <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-accent-soft">
                            <Heart className="h-7 w-7 text-accent" />
                        </span>

                        <h2 className="mt-6 text-2xl font-semibold">
                            Your wishlist is empty
                        </h2>

                        <p className="mt-2 text-ink-soft">
                            Tap the heart on any product to save it here.
                        </p>

                        <Link href="/shop" className="btn-primary mt-8">
                            Continue shopping
                            <ArrowRight className="h-4 w-4" />
                        </Link>
                    </div>
                ) : (
                    <div className="min-w-0 flex-grow space-y-6">

                        {/* Wishlist Header */}
                        <div className="flex items-center justify-between border-b border-line pb-5">
                            <p className="flex items-center gap-2 text-sm text-ink-soft">
                                <Heart className="h-4 w-4 fill-accent text-accent" />
                                <strong className="text-ink">
                                    {items.length}
                                </strong>
                                saved {items.length === 1 ? "item" : "items"}
                            </p>

                            <button
                                onClick={() => setItems([])}
                                className="text-sm font-medium text-ink-mute underline-offset-4 transition hover:text-red-600 hover:underline"
                            >
                                Clear all
                            </button>
                        </div>

                        {/* Wishlist Products */}
                        <div className="grid grid-cols-2 gap-x-4 gap-y-10 lg:grid-cols-4 lg:gap-x-6">
                            {items.map((p) => {
                                const isAdded = added.includes(p.id);

                                return (
                                    <article
                                        key={p.id}
                                        className="group relative flex flex-col"
                                    >
                                        <Link
                                            href={`/product/${p.id}`}
                                            className="relative block aspect-[4/5] overflow-hidden rounded-2xl bg-sand"
                                        >
                                            <ProductImage product={p} />

                                            {p.oldPrice && (
                                                <span className="absolute left-3 top-3 rounded-full bg-accent px-2.5 py-1 text-[11px] font-bold text-white">
                                                    -{Math.round(((p.oldPrice - p.price) / p.oldPrice) * 100)}%
                                                </span>
                                            )}
                                        </Link>

                                        <button
                                            onClick={() => remove(p.id)}
                                            aria-label={`Remove ${p.name} from wishlist`}
                                            className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-ink-soft shadow-sm backdrop-blur transition hover:bg-red-50 hover:text-red-600"
                                        >
                                            <X className="h-4 w-4" />
                                        </button>

                                        <div className="mt-4 flex flex-1 flex-col gap-1.5">
                                            <p className="text-xs font-medium uppercase tracking-wider text-ink-mute">
                                                {p.category}
                                            </p>

                                            <Link
                                                href={`/product/${p.id}`}
                                                className="font-semibold leading-snug transition hover:text-brand-600"
                                            >
                                                {p.name}
                                            </Link>

                                            <Rating
                                                value={p.rating}
                                                reviews={p.reviews}
                                            />

                                            <div className="mt-1 mb-3 flex items-center justify-between">
                                                <div className="flex items-baseline gap-2">
                                                    <span className="font-bold">
                                                        ${p.price.toFixed(2)}
                                                    </span>

                                                    {p.oldPrice && (
                                                        <span className="text-sm text-ink-mute line-through">
                                                            ${p.oldPrice.toFixed(2)}
                                                        </span>
                                                    )}
                                                </div>

                                                <span className="hidden whitespace-nowrap rounded-full bg-brand-50 px-2.5 py-1 text-[11px] font-semibold text-brand-700 sm:inline-block">
                                                    In stock
                                                </span>
                                            </div>

                                            <button
                                                onClick={() => addToCart(p.id)}
                                                className={`${isAdded ? "btn-primary" : "btn-outline"} mt-auto w-full !py-2.5`}
                                            >
                                                {isAdded ? (
                                                    <>
                                                        <Check className="h-4 w-4" />
                                                        Added
                                                    </>
                                                ) : (
                                                    <>
                                                        <ShoppingBag className="h-4 w-4" />
                                                        Add to cart
                                                    </>
                                                )}
                                            </button>
                                        </div>
                                    </article>
                                );
                            })}
                        </div>
                    </div>
                )}
            </div>
        </div>
    </>
);

}