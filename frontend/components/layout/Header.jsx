'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ShoppingBag,
  Search,
  User,
  Heart,
  Bell,
  ChevronDown,
} from 'lucide-react';
import ThemeToggle from '@/components/ui/ThemeToggle';

import MobileMenu from './MobileMenu';
import useAuth from '@/hooks/useAuth';
import {
  getprofileData,
  getCategories,
  getCart,
  getPublicStoreSettings,
} from '@/services/api';

import {
  normalizeRole,
  ADMIN_ROLES,
} from '@/lib/admin-config';

import useCartStore from '@/store/cart-store';
import { usePathname, useSearchParams } from 'next/navigation';

export default function Header() {
  const [themeToggleEnabled, setThemeToggleEnabled] = useState(true);
  useEffect(() => { let active = true; getPublicStoreSettings().then((r) => { if (active && r?.success && r.data?.allowCustomerThemeToggle === false) setThemeToggleEnabled(false); }).catch(() => {}); return () => { active = false; }; }, []);
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const { isLoggedIn, isHydrated, user, setUser } = useAuth();

  const cartCount = useCartStore((state) => state.count);
  const setCartCount = useCartStore((state) => state.setCount);

  const [categories, setCategories] = useState([]);

  const moreMenuRef = useRef(null);

  const authPages = [
    '/login',
    '/register',
    '/forgot-password',
    '/reset-password',
  ];

  const isAuthPage = authPages.includes(pathname);

  // Current shop filters
  const selectedCategory = searchParams.get('category');
  const selectedSale = searchParams.get('onSale');
  const selectedSort = searchParams.get('sort');

  // Determine active navigation item
  const isNavItemActive = (item) => {
    if (pathname !== '/shop') return false;

    if (item.type === 'all') {
      return (
        !selectedCategory &&
        selectedSale !== 'true' &&
        selectedSort !== 'newest'
      );
    }

    if (item.type === 'new') {
      return selectedSort === 'newest';
    }

    if (item.type === 'sale') {
      return selectedSale === 'true';
    }

    if (item.type === 'category') {
      return (
        selectedCategory === item.categorySlug ||
        selectedCategory === item.key
      );
    }

    return false;
  };

  // Close More dropdown on outside click or Escape
  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (
        moreMenuRef.current &&
        !moreMenuRef.current.contains(event.target)
      ) {
        moreMenuRef.current.open = false;
      }
    };

    const handleEscape = (event) => {
      if (event.key === 'Escape' && moreMenuRef.current) {
        moreMenuRef.current.open = false;
      }
    };

    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleEscape);

    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  // Fetch categories
  useEffect(() => {
    let active = true;

    getCategories()
      .then((response) => {
        const rows = Array.isArray(response?.data)
          ? response.data
          : [];

        if (active) {
          setCategories(
            rows
              .filter((item) => Number(item.productCount) > 0)
              .sort(
                (a, b) =>
                  Number(b.productCount) - Number(a.productCount)
              )
          );
        }
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, []);

  // Refresh user profile and cart
  useEffect(() => {
    if (!isHydrated || !isLoggedIn) {
      if (isHydrated && !isLoggedIn) {
        setCartCount(0);
      }

      return;
    }

    let active = true;

    const refreshProfile = () =>
      getprofileData()
        .then((response) => {
          const latestUser =
            response?.data?.user || response?.data;

          if (active && latestUser) {
            setUser(latestUser);
          }
        })
        .catch(() => {});

    const refreshCart = () =>
      getCart()
        .then((response) => {
          const count = (response?.data?.items || []).reduce(
            (sum, item) =>
              sum + (Number(item.quantity) || 0),
            0
          );

          if (active) {
            setCartCount(count);
          }
        })
        .catch(() => {
          if (active) {
            setCartCount(0);
          }
        });

    refreshProfile();
    refreshCart();

    window.addEventListener('mystore:cart-updated', refreshCart);

    return () => {
      active = false;

      window.removeEventListener(
        'mystore:cart-updated',
        refreshCart
      );
    };
  }, [isHydrated, isLoggedIn, setUser, setCartCount]);

  // Account route based on role
  const currentRole = normalizeRole(user?.role);

  const accountHref = ADMIN_ROLES.includes(currentRole)
    ? '/admin'
    : currentRole === 'seller'
      ? '/seller'
      : '/profile';

  // Navigation categories
  const nav = useMemo(() => {
    const visibleCategories = categories.slice(0, 3);
    const remainingCategories = categories.slice(3);

    return {
      visible: [
        {
          href: '/shop',
          label: 'All products',
          type: 'all',
        },
        {
          href: '/shop?sort=newest',
          label: 'New arrivals',
          type: 'new',
        },
        ...visibleCategories.map((category) => ({
          href: `/shop?category=${encodeURIComponent(
            category.slug || category._id
          )}`,
          label: category.name,
          key: category._id,
          categorySlug: category.slug,
          type: 'category',
        })),
      ],

      more: remainingCategories.map((category) => ({
        href: `/shop?category=${encodeURIComponent(
          category.slug || category._id
        )}`,
        label: category.name,
        key: category._id,
        categorySlug: category.slug,
        type: 'category',
      })),
    };
  }, [categories]);

  return (
    // Added w-full max-w-full overflow-x-clip to prevent horizontal scrolling
    <header className="sticky top-0 z-50 w-full max-w-full overflow-x-clip">
      <div className="border-b border-line bg-surface/95 backdrop-blur">
        
        {/* Main Header */}
        <div className="container-x flex h-16 w-full items-center justify-between gap-2 sm:gap-4 md:h-20 md:gap-8">
          
          <div className="flex items-center gap-2 sm:gap-4">
            <MobileMenu
              categories={categories}
              isLoggedIn={isLoggedIn}
              accountHref={accountHref}
            />

            {/* Logo - slightly smaller on mobile to save space */}
            <Link
              href="/"
              className="shrink-0 font-display text-xl font-semibold tracking-tight sm:text-2xl md:text-3xl"
            >
              MyStore<span className="text-accent">.</span>
            </Link>
          </div>

          {/* Search - Desktop Only */}
          <form
            action="/shop"
            className="relative mx-auto hidden max-w-xl flex-1 md:block"
          >
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-mute" />
            <input
              type="search"
              name="q"
              aria-label="Search products and brands"
              placeholder="Search for products, brands and more"
              className="w-full rounded-full border border-transparent bg-sand py-3 pl-11 pr-4 text-sm text-ink outline-none transition placeholder:text-ink-mute focus:border-brand-500 focus:bg-surface focus:ring-4 focus:ring-brand-500/10"
            />
          </form>

          {/* Header Actions */}
          <div className="flex shrink-0 items-center gap-0.5 sm:gap-1">
            {themeToggleEnabled && <ThemeToggle />}
            
            {isLoggedIn && (
              <Link
                href="/profile/notifications"
                aria-label="Notifications"
                className="hidden rounded-full p-2 transition hover:bg-sand sm:block sm:p-2.5"
              >
                <Bell className="h-5 w-5" />
              </Link>
            )}

            <Link
              href="/shop"
              aria-label="Search"
              className="rounded-full p-2 transition hover:bg-sand md:hidden sm:p-2.5"
            >
              <Search className="h-5 w-5" />
            </Link>

            <Link
              href="/profile/wishlist"
              aria-label="Wishlist"
              className="hidden rounded-full p-2.5 transition hover:bg-sand sm:block"
            >
              <Heart className="h-5 w-5" />
            </Link>

            {isLoggedIn ? (
              <Link
                href={accountHref}
                className="hidden items-center gap-2 rounded-full p-2.5 text-sm font-medium transition hover:bg-sand sm:flex lg:px-4"
              >
                <User className="h-5 w-5" />
                <span className="hidden lg:inline">Account</span>
              </Link>
            ) : (
              <Link
                href="/login"
                className="hidden items-center gap-2 rounded-full p-2.5 text-sm font-medium transition hover:bg-sand sm:flex lg:px-4"
              >
                <User className="h-5 w-5" />
                <span className="hidden lg:inline">Sign in</span>
              </Link>
            )}

            <Link
              href={isLoggedIn ? accountHref : '/login'}
              aria-label="Account"
              className="rounded-full p-2 transition hover:bg-sand sm:hidden"
            >
              <User className="h-5 w-5" />
            </Link>

            {/* Cart */}
            <Link
              href="/cart"
              aria-label={`Cart, ${cartCount} items`}
              className="relative ml-0.5 flex items-center gap-2 rounded-full bg-brand-600 p-2 text-white transition hover:bg-brand-700 sm:ml-1 sm:p-2.5 md:px-5 md:py-2.5"
            >
              <ShoppingBag className="h-5 w-5" />

              <span className="hidden text-sm font-semibold md:inline">
                Cart
              </span>

              {/* Fixed badge position so it doesn't push the layout width */}
              <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-accent px-1 text-[10px] font-bold md:static md:h-5 md:min-w-5 md:text-[11px]">
                {cartCount}
              </span>
            </Link>
          </div>
        </div>

        {/* Desktop Navigation */}
        <nav aria-label="Main navigation" className="hidden border-t border-line md:block">
          {!isAuthPage && (
            <div className="container-x flex h-12 items-center justify-center gap-5 px-4 text-sm font-medium lg:gap-8">
              {nav.visible.map((item) => {
                const active = isNavItemActive(item);

                return (
                  <Link
                    key={item.key || item.label}
                    href={item.href}
                    title={item.label}
                    aria-current={active ? 'page' : undefined}
                    className={`relative whitespace-nowrap py-3 transition after:absolute after:inset-x-0 after:bottom-2 after:h-px after:origin-left after:scale-x-0 after:bg-current after:transition hover:after:scale-x-100 ${
                      active
                        ? 'font-semibold text-accent after:scale-x-100'
                        : 'font-medium text-ink-soft hover:text-ink'
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}

              {nav.more.length > 0 && (
                <details
                  ref={moreMenuRef}
                  className="group relative shrink-0"
                >
                  <summary className="flex cursor-pointer list-none items-center gap-1 whitespace-nowrap py-3 text-ink-soft transition hover:text-ink [&::-webkit-details-marker]:hidden">
                    More
                    <ChevronDown className="h-4 w-4 transition-transform group-open:rotate-180" />
                  </summary>

                  <div className="absolute right-0 top-full z-50 mt-1 max-h-80 w-64 overflow-y-auto rounded-xl border border-line bg-surface p-2 shadow-xl">
                    {nav.more.map((category) => {
                      const active = isNavItemActive(category);

                      return (
                        <Link
                          key={category.key}
                          href={category.href}
                          title={category.label}
                          aria-current={active ? 'page' : undefined}
                          onClick={() => {
                            if (moreMenuRef.current) {
                              moreMenuRef.current.open = false;
                            }
                          }}
                          className={`block truncate rounded-lg px-4 py-3 text-sm transition ${
                            active
                              ? 'bg-sand font-semibold text-accent'
                              : 'text-ink-soft hover:bg-sand hover:text-ink'
                          }`}
                        >
                          {category.label}
                        </Link>
                      );
                    })}
                  </div>
                </details>
              )}
            </div>
          )}
        </nav>
      </div>
    </header>
  );
}