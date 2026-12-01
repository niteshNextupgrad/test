// components/layout/Header.jsx
"use client"
import Link from 'next/link';
import { ShoppingBag, Search, User, Heart, Truck, Phone } from 'lucide-react';
import MobileMenu from './MobileMenu';
import useAuth from '@/hooks/useAuth';

const nav = [
  { href: '/shop', label: 'New arrivals' },
  { href: '/shop', label: 'Clothing' },
  { href: '/shop', label: 'Electronics' },
  { href: '/shop', label: 'Home & Living' },
  { href: '/shop', label: 'Accessories' },
  { href: '/shop', label: 'Sale', accent: true },
];

export default function Header() {
  const { isLoggedIn } = useAuth();
  return (
    <header className="sticky top-0 z-50">
      {/* Announcement bar */}
      {/* <div className="bg-brand-900 text-[13px] text-white/90">
        <div className="container-x flex h-9 items-center justify-between">
          <p className="flex items-center gap-2">
            <Truck className="h-3.5 w-3.5 text-gold" />
            <span>Free shipping on orders over <strong className="font-semibold text-white">$50</strong></span>
          </p>
          <p className="hidden items-center gap-2 sm:flex">
            <Phone className="h-3.5 w-3.5" /> Need help? +1 (555) 123-4567
          </p>
        </div>
      </div> */}

      {/* Main bar */}
      <div className="border-b border-line bg-white/95 backdrop-blur">
        <div className="container-x flex h-16 items-center gap-4 md:h-20 md:gap-8">
          <MobileMenu />

          <Link href="/" className="font-display text-2xl font-semibold tracking-tight md:text-3xl">
            MyStore<span className="text-accent">.</span>
          </Link>

          {/* Search */}
          <form action="/shop" className="relative mx-auto hidden max-w-xl flex-1 md:block">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-mute" />
            <input
              type="search"
              name="q"
              placeholder="Search for products, brands and more"
              className="w-full rounded-full border border-transparent bg-sand py-3 pl-11 pr-4 text-sm outline-none transition placeholder:text-ink-mute focus:border-brand-500 focus:bg-white focus:ring-4 focus:ring-brand-500/10"
            />
          </form>

          <div className="ml-auto flex items-center gap-1 md:ml-0">
            <Link href="/shop" aria-label="Search" className="rounded-full p-2.5 transition hover:bg-sand md:hidden">
              <Search className="h-5 w-5" />
            </Link>
            <Link href="/profile/wishlist" aria-label="Wishlist" className="hidden rounded-full p-2.5 transition hover:bg-sand sm:block">
              <Heart className="h-5 w-5" />
            </Link>
            {
              isLoggedIn ? (
                <Link href="/profile" className="hidden items-center gap-2 rounded-full p-2.5 text-sm font-medium transition hover:bg-sand sm:flex lg:px-4">
                  <User className="h-5 w-5" />
                  <span className="hidden lg:inline">Account</span>
                </Link>
              ) : (
                <Link href="/login" className="hidden items-center gap-2 rounded-full p-2.5 text-sm font-medium transition hover:bg-sand sm:flex lg:px-4">
                  <User className="h-5 w-5" />
                  <span className="hidden lg:inline">Sign in</span>
                </Link>
              )
            }

            <Link href="/login" aria-label="Account" className="rounded-full p-2.5 transition hover:bg-sand sm:hidden">
              <User className="h-5 w-5" />
            </Link>
            <Link href="/cart" aria-label="Cart" className="relative ml-1 flex items-center gap-2 rounded-full bg-brand-600 p-2.5 text-white transition hover:bg-brand-700 md:px-5 md:py-2.5">
              <ShoppingBag className="h-5 w-5" />
              <span className="hidden text-sm font-semibold md:inline">Cart</span>
              <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-accent text-[11px] font-bold md:static md:h-5 md:w-5">
                2
              </span>
            </Link>
          </div>
        </div>

        {/* Category nav */}
        <nav className="hidden border-t border-line md:block">
          <div className="container-x flex h-12 items-center justify-center gap-9 text-sm font-medium">
            {nav.map((item) => (
              <Link
                key={item.label}
                href={item.href}
                className={`relative py-3 transition after:absolute after:inset-x-0 after:bottom-2 after:h-px after:origin-left after:scale-x-0 after:bg-current after:transition hover:after:scale-x-100 ${item.accent ? 'text-accent' : 'text-ink-soft hover:text-ink'
                  }`}
              >
                {item.label}
              </Link>
            ))}
          </div>
        </nav>
      </div>
    </header>
  );
}
