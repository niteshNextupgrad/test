'use client';

import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';

import {
  Menu,
  X,
  ChevronRight,
  User,
  ShoppingBag,
  Package,
  Heart,
  Tag,
  Home,
  Sparkles,
} from 'lucide-react';

export default function MobileMenu({
  categories = [],
  isLoggedIn = false,
  accountHref = '/login',
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  const close = () => setIsOpen(false);

  // Ensure portal is rendered only on the client
  useEffect(() => {
    setMounted(true);
  }, []);

  // Lock background scrolling while menu is open
  useEffect(() => {
    if (!isOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleEscape = (event) => {
      if (event.key === 'Escape') close();
    };

    document.addEventListener('keydown', handleEscape);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', handleEscape);
    };
  }, [isOpen]);

  const shopLinks = [
    {
      href: '/shop',
      label: 'All products',
      icon: ShoppingBag,
    },
    {
      href: '/shop?sort=newest',
      label: 'New arrivals',
      icon: Sparkles,
    },
    {
      href: '/shop?onSale=true',
      label: 'Special offers',
      icon: Tag,
      accent: true,
    },
  ];

  const companyLinks = [
    { href: '/about', label: 'About us' },
    { href: '/contact', label: 'Contact us' },
    { href: '/faq', label: 'FAQs' },
  ];

  return (
    <>
      {/* Mobile menu button */}
      <div className="shrink-0 md:hidden">
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          aria-label="Open navigation menu"
          aria-expanded={isOpen}
          className="flex h-10 w-10 items-center justify-center rounded-full transition hover:bg-sand active:scale-95"
        >
          <Menu className="h-6 w-6" />
        </button>
      </div>

      {/* Render drawer directly inside document.body */}
      {mounted &&
        isOpen &&
        createPortal(
          <div className="fixed inset-0 z-[9999] md:hidden">

            {/* Background overlay */}
            <button
              type="button"
              aria-label="Close navigation menu"
              onClick={close}
              className="absolute inset-0 h-full w-full bg-black/50 backdrop-blur-sm"
            />

            {/* Drawer */}
            <aside
              className="absolute inset-y-0 left-0 flex w-[85vw] max-w-[360px] flex-col overflow-hidden bg-surface shadow-2xl"
              style={{
                paddingTop: 'env(safe-area-inset-top)',
              }}
            >
              {/* Header */}
              <div className="flex shrink-0 items-center justify-between border-b border-line px-5 py-4">
                <Link
                  href="/"
                  onClick={close}
                  className="font-display text-2xl font-semibold"
                >
                  MyStore<span className="text-accent">.</span>
                </Link>

                <button
                  type="button"
                  onClick={close}
                  aria-label="Close menu"
                  className="flex h-10 w-10 items-center justify-center rounded-full bg-sand transition hover:bg-line"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* Scrollable content */}
              <nav className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-contain px-5 py-5">

                <Link
                  href="/"
                  onClick={close}
                  className="mb-6 flex items-center gap-3 rounded-xl bg-sand px-4 py-3.5 text-sm font-semibold text-ink"
                >
                  <Home className="h-5 w-5" />
                  Home
                  <ChevronRight className="ml-auto h-4 w-4" />
                </Link>

                {/* Shop links */}
                <div className="mb-7">
                  <p className="mb-3 px-2 text-[11px] font-bold uppercase tracking-[0.18em] text-ink-mute">
                    Shop
                  </p>

                  <div className="space-y-1">
                    {shopLinks.map((item) => {
                      const Icon = item.icon;

                      return (
                        <Link
                          key={item.href}
                          href={item.href}
                          onClick={close}
                          className={`flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium transition hover:bg-sand ${
                            item.accent ? 'text-accent' : 'text-ink'
                          }`}
                        >
                          <Icon className="h-5 w-5" />
                          {item.label}
                          <ChevronRight className="ml-auto h-4 w-4 text-ink-mute" />
                        </Link>
                      );
                    })}
                  </div>
                </div>

                {/* Categories */}
                {categories.length > 0 && (
                  <div className="mb-7">
                    <p className="mb-3 px-2 text-[11px] font-bold uppercase tracking-[0.18em] text-ink-mute">
                      Categories
                    </p>

                    <div className="space-y-1">
                      {categories.map((category) => (
                        <Link
                          key={category._id || category.slug}
                          href={`/shop?category=${encodeURIComponent(
                            category.slug || category._id
                          )}`}
                          onClick={close}
                          className="flex items-center justify-between rounded-xl px-3 py-3 text-sm font-medium text-ink-soft transition hover:bg-sand hover:text-ink"
                        >
                          <span className="min-w-0 truncate">
                            {category.name}
                          </span>

                          <ChevronRight className="ml-3 h-4 w-4 shrink-0 text-ink-mute" />
                        </Link>
                      ))}
                    </div>
                  </div>
                )}

                {/* Information */}
                <div className="border-t border-line pt-6">
                  <p className="mb-3 px-2 text-[11px] font-bold uppercase tracking-[0.18em] text-ink-mute">
                    Information
                  </p>

                  <div className="space-y-1">
                    {companyLinks.map((item) => (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={close}
                        className="flex items-center justify-between rounded-xl px-3 py-3 text-sm font-medium text-ink-soft transition hover:bg-sand hover:text-ink"
                      >
                        {item.label}
                        <ChevronRight className="h-4 w-4 text-ink-mute" />
                      </Link>
                    ))}
                  </div>
                </div>
              </nav>

              {/* Bottom actions */}
              <div
                className="shrink-0 border-t border-line bg-surface px-5 pb-4 pt-4"
                style={{
                  paddingBottom: 'max(1rem, env(safe-area-inset-bottom))',
                }}
              >
                <Link
                  href={accountHref}
                  onClick={close}
                  className="btn-dark flex w-full justify-center py-3.5"
                >
                  <User className="h-4 w-4" />
                  {isLoggedIn ? 'My account' : 'Sign in / Register'}
                </Link>

                <div className="mt-3 grid grid-cols-2 gap-3">
                  {isLoggedIn && (
                    <Link
                      href="/profile/orders"
                      onClick={close}
                      className="btn-outline flex justify-center py-3"
                    >
                      <Package className="h-4 w-4" />
                      Orders
                    </Link>
                  )}

                  <Link
                    href="/profile/wishlist"
                    onClick={close}
                    className="btn-outline flex justify-center py-3"
                  >
                    <Heart className="h-4 w-4" />
                    Wishlist
                  </Link>

                  <Link
                    href="/cart"
                    onClick={close}
                    className="btn-outline flex justify-center py-3"
                  >
                    <ShoppingBag className="h-4 w-4" />
                    Cart
                  </Link>
                </div>
              </div>
            </aside>
          </div>,
          document.body
        )}
    </>
  );
}