'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ShoppingBag, Search, User, Heart, Bell } from 'lucide-react';
import MobileMenu from './MobileMenu';
import useAuth from '@/hooks/useAuth';
import { getprofileData, getCategories, getCart } from '@/services/api';
import { normalizeRole, ADMIN_ROLES } from '@/lib/admin-config';
import useCartStore from '@/store/cart-store';

export default function Header() {
  const { isLoggedIn, isHydrated, user, setUser } = useAuth();
  const cartCount = useCartStore((state) => state.count);
  const setCartCount = useCartStore((state) => state.setCount);
  const [categories, setCategories] = useState([]);

  useEffect(() => {
    let active = true;
    getCategories().then((response) => {
      const rows = Array.isArray(response?.data) ? response.data : [];
      if (active) setCategories(rows.filter((item) => Number(item.productCount) > 0).sort((a, b) => Number(b.productCount) - Number(a.productCount)));
    }).catch(() => {});
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!isHydrated || !isLoggedIn) {
      if (isHydrated && !isLoggedIn) setCartCount(0);
      return;
    }
    let active = true;
    const refreshProfile = () => getprofileData().then((response) => {
      const latestUser = response?.data?.user || response?.data;
      if (active && latestUser) setUser(latestUser);
    }).catch(() => {});
    const refreshCart = () => getCart().then((response) => {
      const count = (response?.data?.items || []).reduce((sum, item) => sum + (Number(item.quantity) || 0), 0);
      if (active) setCartCount(count);
    }).catch(() => { if (active) setCartCount(0); });
    refreshProfile();
    refreshCart();
    window.addEventListener('mystore:cart-updated', refreshCart);
    return () => { active = false; window.removeEventListener('mystore:cart-updated', refreshCart); };
  }, [isHydrated, isLoggedIn, setUser, setCartCount]);

  const accountHref = ADMIN_ROLES.includes(normalizeRole(user?.role)) ? '/admin' : '/profile';
  const nav = useMemo(() => [
    { href: '/shop', label: 'All products' },
    { href: '/shop?sort=newest', label: 'New arrivals' },
    ...categories.map((category) => ({ href: `/shop?category=${encodeURIComponent(category.slug || category._id)}`, label: category.name, key: category._id })),
    { href: '/shop?onSale=true', label: 'Sale', accent: true },
  ], [categories]);

  return (
    <header className="sticky top-0 z-50">
      <div className="border-b border-line bg-white/95 backdrop-blur">
        <div className="container-x flex h-16 items-center gap-4 md:h-20 md:gap-8">
          <MobileMenu categories={categories} isLoggedIn={isLoggedIn} accountHref={accountHref} />
          <Link href="/" className="font-display text-2xl font-semibold tracking-tight md:text-3xl">MyStore<span className="text-accent">.</span></Link>
          <form action="/shop" className="relative mx-auto hidden max-w-xl flex-1 md:block">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-mute" />
            <input type="search" name="q" placeholder="Search for products, brands and more" className="w-full rounded-full border border-transparent bg-sand py-3 pl-11 pr-4 text-sm outline-none transition placeholder:text-ink-mute focus:border-brand-500 focus:bg-white focus:ring-4 focus:ring-brand-500/10" />
          </form>
          <div className="ml-auto flex items-center gap-1 md:ml-0">
            {isLoggedIn && <Link href="/profile/notifications" aria-label="Notifications" className="rounded-full p-2.5 transition hover:bg-sand"><Bell className="h-5 w-5"/></Link>}
            <Link href="/shop" aria-label="Search" className="rounded-full p-2.5 transition hover:bg-sand md:hidden"><Search className="h-5 w-5" /></Link>
            <Link href="/profile/wishlist" aria-label="Wishlist" className="hidden rounded-full p-2.5 transition hover:bg-sand sm:block"><Heart className="h-5 w-5" /></Link>
            {isLoggedIn ? <Link href={accountHref} className="hidden items-center gap-2 rounded-full p-2.5 text-sm font-medium transition hover:bg-sand sm:flex lg:px-4"><User className="h-5 w-5" /><span className="hidden lg:inline">Account</span></Link> : <Link href="/login" className="hidden items-center gap-2 rounded-full p-2.5 text-sm font-medium transition hover:bg-sand sm:flex lg:px-4"><User className="h-5 w-5" /><span className="hidden lg:inline">Sign in</span></Link>}
            <Link href={isLoggedIn ? accountHref : '/login'} aria-label="Account" className="rounded-full p-2.5 transition hover:bg-sand sm:hidden"><User className="h-5 w-5" /></Link>
            <Link href="/cart" aria-label={`Cart, ${cartCount} items`} className="relative ml-1 flex items-center gap-2 rounded-full bg-brand-600 p-2.5 text-white transition hover:bg-brand-700 md:px-5 md:py-2.5">
              <ShoppingBag className="h-5 w-5" /><span className="hidden text-sm font-semibold md:inline">Cart</span>
              <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-accent px-1 text-[11px] font-bold md:static md:h-5">{cartCount}</span>
            </Link>
          </div>
        </div>
        <nav className="hidden border-t border-line md:block"><div className="container-x flex h-12 items-center justify-center gap-9 text-sm font-medium">
          {nav.map((item) => <Link key={item.key || item.label} href={item.href} className={`relative py-3 transition after:absolute after:inset-x-0 after:bottom-2 after:h-px after:origin-left after:scale-x-0 after:bg-current after:transition hover:after:scale-x-100 ${item.accent ? 'text-accent' : 'text-ink-soft hover:text-ink'}`}>{item.label}</Link>)}
        </div></nav>
      </div>
    </header>
  );
}
