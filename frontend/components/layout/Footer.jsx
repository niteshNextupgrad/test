import Link from 'next/link';
import { Mail, ArrowRight, ShieldCheck, RotateCcw, Truck, Headphones } from 'lucide-react';

const perks = [
  { icon: Truck, title: 'Free shipping', text: 'On orders over $50' },
  { icon: RotateCcw, title: '30-day returns', text: 'Hassle-free refunds' },
  { icon: ShieldCheck, title: 'Secure payment', text: '256-bit SSL encryption' },
  { icon: Headphones, title: '24/7 support', text: "We're always here" },
];

export default function Footer() {
  return (
    <footer className="mt-auto">
      {/* Perks strip */}
      <div className="border-y border-line bg-white">
        <div className="container-x grid grid-cols-2 gap-6 py-8 lg:grid-cols-4">
          {perks.map(({ icon: Icon, title, text }) => (
            <div key={title} className="flex items-center gap-3">
              <span className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-600">
                <Icon className="h-5 w-5" />
              </span>
              <div>
                <p className="text-sm font-semibold">{title}</p>
                <p className="text-xs text-ink-mute">{text}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-brand-900 text-white">
        <div className="container-x grid gap-12 py-16 lg:grid-cols-12">
          {/* Brand + newsletter */}
          <div className="lg:col-span-5">
            <h3 className="font-display text-3xl font-semibold">MyStore<span className="text-gold">.</span></h3>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-white/65">
              Thoughtfully made products for everyday life. Join our list for early access to new arrivals and 10% off your first order.
            </p>
            <form className="mt-6 flex max-w-sm items-center rounded-full bg-white/10 p-1.5 ring-1 ring-white/15 focus-within:ring-gold">
              <Mail className="ml-3 h-4 w-4 flex-shrink-0 text-white/50" />
              <input
                type="email"
                placeholder="Your email address"
                style={{outline:'none'}}
                className="min-w-0 flex-1 bg-transparent px-3 text-sm text-white outline-none placeholder:text-white/40"
              />
              <button type="button" aria-label="Subscribe" className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full bg-gold text-brand-900 transition hover:bg-white">
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>
          </div>

          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 lg:col-span-7">
            <div>
              <h4 className="mb-5 text-xs font-semibold uppercase tracking-[0.18em] text-gold">Shop</h4>
              <ul className="space-y-3 text-sm text-white/70">
                <li><Link href="/shop" className="transition hover:text-white">All products</Link></li>
                <li><Link href="/shop" className="transition hover:text-white">New arrivals</Link></li>
                <li><Link href="/cart" className="transition hover:text-white">My cart</Link></li>
                <li><Link href="/profile" className="transition hover:text-white">My account</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="mb-5 text-xs font-semibold uppercase tracking-[0.18em] text-gold">Company</h4>
              <ul className="space-y-3 text-sm text-white/70">
                <li><Link href="/about" className="transition hover:text-white">About us</Link></li>
                <li><Link href="/contact" className="transition hover:text-white">Contact us</Link></li>
                <li><Link href="/profile/orders" className="transition hover:text-white">Track order</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="mb-5 text-xs font-semibold uppercase tracking-[0.18em] text-gold">Legal</h4>
              <ul className="space-y-3 text-sm text-white/70">
                <li><Link href="/privacy" className="transition hover:text-white">Privacy policy</Link></li>
                <li><Link href="/terms" className="transition hover:text-white">Terms of service</Link></li>
              </ul>
            </div>
          </div>
        </div>

        <div className="border-t border-white/10">
          <div className="container-x flex flex-col items-center justify-between gap-4 py-6 text-xs text-white/50 sm:flex-row">
            <p>&copy; {new Date().getFullYear()} MyStore. All rights reserved.</p>
            <div className="flex items-center gap-2">
              {['VISA', 'Mastercard', 'Razorpay', 'Stripe'].map((p) => (
                <span key={p} className="rounded-md bg-white/10 px-2.5 py-1 text-[10px] font-semibold tracking-wide text-white/70">{p}</span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
