import Link from 'next/link';
import { ArrowRight, ShieldCheck, RotateCcw, Truck, Headphones } from 'lucide-react';
import NewsletterForm from './NewsletterForm';
import StoreContactInfo from './StoreContactInfo';

const perks = [
  { icon: Truck, title: 'Free shipping', text: 'On orders of ₹500 or more' },
  { icon: ShieldCheck, title: 'Secure checkout', text: 'Online payment via Razorpay' },
  { icon: RotateCcw, title: 'Order updates', text: 'Track status from your account' },
  { icon: Headphones, title: 'Customer support', text: 'Send us an enquiry anytime' },
];

export default function Footer() {
  return (
    <footer className="mt-auto">
      {/* Perks strip */}
      <div className="border-y border-line bg-surface">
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

      <div className="bg-[#0f2a1f] text-white dark:border-t dark:border-line dark:bg-[#0b120e]">
        <div className="container-x grid gap-12 py-16 lg:grid-cols-12">
          {/* Brand + newsletter */}
          <div className="lg:col-span-5">
            <h3 className="font-display text-3xl font-semibold">MyStore<span className="text-gold">.</span></h3>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-white/65">
              Browse our live product catalogue, manage your account and track your orders from one place.
            </p>
            <Link href="/shop" className="btn-light mt-6 inline-flex px-6 py-3">Explore products <ArrowRight className="h-4 w-4" /></Link>
            <div className="mt-8"><h4 className="text-sm font-semibold">Get product updates and offers</h4><NewsletterForm /></div>
          </div>


          <div className="grid grid-cols-2 gap-8 sm:grid-cols-2 lg:col-span-7 lg:grid-cols-3">
            {/* Shop */}
            <div>
              <h4 className="mb-5 text-xs font-semibold uppercase tracking-[0.18em] text-gold">
                Shop
              </h4>
              <ul className="space-y-3 text-sm text-white/70">
                <li><Link href="/shop" className="transition hover:text-white">All products</Link></li>
                <li><Link href="/shop?sort=newest" className="transition hover:text-white">New arrivals</Link></li>
                <li><Link href="/cart" className="transition hover:text-white">My cart</Link></li>
                <li><Link href="/profile" className="transition hover:text-white">My account</Link></li>
              </ul>
            </div>

            {/* Company */}
            <div>
              <h4 className="mb-5 text-xs font-semibold uppercase tracking-[0.18em] text-gold">
                Company
              </h4>
              <ul className="space-y-3 text-sm text-white/70">
                <li><Link href="/about" className="transition hover:text-white">About us</Link></li>
                <li><Link href="/contact" className="transition hover:text-white">Contact us</Link></li>
                <li><Link href="/profile/orders" className="transition hover:text-white">Track order</Link></li>
              </ul>
              <StoreContactInfo />
            </div>

            {/* Customer Support */}
            <div>
              <h4 className="mb-5 text-xs font-semibold uppercase tracking-[0.18em] text-gold">
                Customer Support
              </h4>
              <ul className="space-y-3 text-sm text-white/70">
                <li><Link href="/faq" className="transition hover:text-white">FAQs</Link></li>
                <li><Link href="/contact" className="transition hover:text-white">Help & Support</Link></li>
              </ul>
            </div>

            {/* Legal */}
            <div>
              <h4 className="mb-5 text-xs font-semibold uppercase tracking-[0.18em] text-gold">
                Legal
              </h4>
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
              {['COD', 'Cards', 'UPI', 'Razorpay'].map((p) => (
                <span key={p} className="rounded-md bg-white/10 px-2.5 py-1 text-[10px] font-semibold tracking-wide text-white/70">{p}</span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
