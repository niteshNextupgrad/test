'use client';
import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Menu, X, ChevronRight, User, ShoppingBag, Package } from 'lucide-react';

const links = [
  { href: '/shop', label: 'Shop all' },
  { href: '/shop', label: 'Clothing' },
  { href: '/shop', label: 'Electronics' },
  { href: '/shop', label: 'Home & Living' },
  { href: '/about', label: 'About us' },
  { href: '/contact', label: 'Contact' },
];

export default function MobileMenu() {
  const [isOpen, setIsOpen] = useState(false);

  // Lock page scroll while the drawer is open
  useEffect(() => {
    document.body.style.overflow = isOpen ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [isOpen]);

  const close = () => setIsOpen(false);

  return (
    <div className="md:hidden">
      <button onClick={() => setIsOpen(true)} aria-label="Open menu" className="-ml-2 rounded-full p-2.5 transition hover:bg-sand">
        <Menu className="h-6 w-6" />
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-[60]">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={close} />
          <div className="animate-pop-in absolute inset-y-0 left-0 flex w-[85%] max-w-sm flex-col bg-white shadow-2xl">
            <div className="flex h-16 items-center justify-between border-b border-line px-5">
              <span className="font-display text-2xl font-semibold">MyStore<span className="text-accent">.</span></span>
              <button onClick={close} aria-label="Close menu" className="rounded-full p-2 hover:bg-sand">
                <X className="h-5 w-5" />
              </button>
            </div>

            <nav className="flex-1 overflow-y-auto px-3 py-4">
              {links.map((l) => (
                <Link key={l.label} href={l.href} onClick={close}
                  className="flex items-center justify-between rounded-xl px-3 py-3.5 text-base font-medium hover:bg-sand">
                  {l.label} <ChevronRight className="h-4 w-4 text-ink-mute" />
                </Link>
              ))}
            </nav>

            <div className="grid gap-2 border-t border-line p-4">
              <Link href="/login" onClick={close} className="btn-dark"><User className="h-4 w-4" /> Sign in / Register</Link>
              <div className="grid grid-cols-2 gap-2">
                <Link href="/profile/orders" onClick={close} className="btn-outline"><Package className="h-4 w-4" /> Orders</Link>
                <Link href="/cart" onClick={close} className="btn-outline"><ShoppingBag className="h-4 w-4" /> Cart</Link>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
