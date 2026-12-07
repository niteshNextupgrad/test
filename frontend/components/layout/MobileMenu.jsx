'use client';
import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Menu, X, ChevronRight, User, ShoppingBag, Package } from 'lucide-react';

export default function MobileMenu({ categories = [], isLoggedIn = false, accountHref = '/login' }) {
  const [isOpen, setIsOpen] = useState(false);
  useEffect(() => { document.body.style.overflow = isOpen ? 'hidden' : ''; return () => { document.body.style.overflow = ''; }; }, [isOpen]);
  const close = () => setIsOpen(false);
  const links = [
    { href: '/shop', label: 'Shop all' },
    { href: '/shop?sort=newest', label: 'New arrivals' },
    ...categories.map((category) => ({ href: `/shop?category=${encodeURIComponent(category.slug || category._id)}`, label: category.name })),
    { href: '/shop?onSale=true', label: 'Sale' },
    { href: '/about', label: 'About us' },
    { href: '/contact', label: 'Contact' },
  ];
  return <div className="md:hidden">
    <button onClick={() => setIsOpen(true)} aria-label="Open menu" className="-ml-2 rounded-full p-2.5 transition hover:bg-sand"><Menu className="h-6 w-6" /></button>
    {isOpen && <div className="fixed inset-0 z-[60]"><button aria-label="Close menu overlay" className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={close} /><div className="animate-pop-in absolute inset-y-0 left-0 flex w-[85%] max-w-sm flex-col bg-white shadow-2xl">
      <div className="flex h-16 items-center justify-between border-b border-line px-5"><span className="font-display text-2xl font-semibold">MyStore<span className="text-accent">.</span></span><button onClick={close} aria-label="Close menu" className="rounded-full p-2 hover:bg-sand"><X className="h-5 w-5" /></button></div>
      <nav className="flex-1 overflow-y-auto px-3 py-4">{links.map((item) => <Link key={item.label} href={item.href} onClick={close} className="flex items-center justify-between rounded-xl px-3 py-3.5 text-base font-medium hover:bg-sand">{item.label}<ChevronRight className="h-4 w-4 text-ink-mute" /></Link>)}</nav>
      <div className="grid gap-2 border-t border-line p-4"><Link href={isLoggedIn ? accountHref : '/login'} onClick={close} className="btn-dark"><User className="h-4 w-4" /> {isLoggedIn ? 'My account' : 'Sign in / Register'}</Link><div className="grid grid-cols-2 gap-2">{isLoggedIn && <Link href="/profile/orders" onClick={close} className="btn-outline"><Package className="h-4 w-4" /> Orders</Link>}<Link href="/cart" onClick={close} className="btn-outline"><ShoppingBag className="h-4 w-4" /> Cart</Link></div></div>
    </div></div>}
  </div>;
}
