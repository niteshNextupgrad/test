import Link from 'next/link';
import { ArrowRight, ArrowUpRight, Star, Shirt, Headphones, Lamp, Watch, Quote } from 'lucide-react';
import ProductCard from '@/components/ui/ProductCard';
import { products, categories } from '@/lib/products';

const catIcons = { shirt: Shirt, headphones: Headphones, lamp: Lamp, watch: Watch };

const reviews = [
  { name: 'Sarah M.', role: 'Verified buyer', text: 'The quality is far beyond what I expected for the price. Arrived in two days and packaged beautifully.' },
  { name: 'Daniel K.', role: 'Verified buyer', text: 'Easy checkout, quick delivery and the headphones sound incredible. Support answered within minutes.' },
  { name: 'Priya R.', role: 'Verified buyer', text: 'I have ordered three times now. Consistent quality every time, and returns were genuinely painless.' },
];

export default function HomePage() {
  return (
    <div className="flex flex-col">
      {/* ---------------- HERO ---------------- */}
      <section className="relative overflow-hidden bg-sand">
        <div className="absolute -left-24 top-10 h-72 w-72 rounded-full bg-brand-100/70 blur-3xl" />
        <div className="absolute -right-20 bottom-0 h-80 w-80 rounded-full bg-accent-soft blur-3xl" />

        <div className="container-x relative grid items-center gap-12 py-16 md:py-24 lg:grid-cols-2">
          <div className="animate-fade-up">
            <span className="inline-flex items-center gap-2 rounded-full border border-line bg-white px-4 py-1.5 text-xs font-semibold text-ink-soft">
              <span className="h-1.5 w-1.5 rounded-full bg-accent" /> New season collection is here
            </span>
            <h1 className="mt-6 text-5xl font-semibold leading-[1.05] md:text-7xl">
              Made to last.<br />
              <span className="italic text-brand-600">Designed to love.</span>
            </h1>
            <p className="mt-6 max-w-lg text-lg leading-relaxed text-ink-soft">
              Discover premium everyday essentials, from timeless clothing to smart tech and warm home pieces, with free delivery on orders over $50.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/shop" className="btn-primary px-8 py-4">
                Shop the collection <ArrowRight className="h-4 w-4" />
              </Link>
              <Link href="/about" className="btn-outline px-8 py-4">Our story</Link>
            </div>

            <div className="mt-10 flex items-center gap-4">
              <div className="flex -space-x-2">
                {['bg-brand-500', 'bg-accent', 'bg-gold', 'bg-ink'].map((c, i) => (
                  <span key={i} className={`h-9 w-9 rounded-full border-2 border-sand ${c}`} />
                ))}
              </div>
              <div>
                <div className="flex">
                  {[1, 2, 3, 4, 5].map((i) => <Star key={i} className="h-4 w-4 fill-gold text-gold" />)}
                </div>
                <p className="mt-0.5 text-xs text-ink-soft"><strong className="text-ink">4.9/5</strong> from 100,000+ happy customers</p>
              </div>
            </div>
          </div>

          {/* Hero visual: layered product tiles */}
          <div className="relative mx-auto hidden h-[520px] w-full max-w-lg lg:block">
            <div className="absolute right-0 top-0 h-[360px] w-[300px] rotate-3 overflow-hidden rounded-[2rem] bg-gradient-to-br from-[#e5d3c2] to-[#c19b7a] shadow-xl">
              <Shirt className="absolute inset-0 m-auto h-28 w-28 text-white/70" strokeWidth={1} />
            </div>
            <div className="absolute bottom-0 left-0 h-[300px] w-[260px] -rotate-6 overflow-hidden rounded-[2rem] bg-gradient-to-br from-[#cfdcd6] to-[#7fa595] shadow-xl">
              <Headphones className="absolute inset-0 m-auto h-24 w-24 text-white/70" strokeWidth={1} />
            </div>
            <div className="absolute bottom-10 right-4 rounded-2xl bg-white p-4 shadow-2xl">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-mute">Best seller</p>
              <p className="mt-1 font-semibold">Aero Headphones</p>
              <div className="mt-2 flex items-center justify-between gap-6">
                <span className="font-bold">$149</span>
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-600 text-white"><ArrowUpRight className="h-4 w-4" /></span>
              </div>
            </div>
            <div className="absolute left-6 top-8 rounded-full bg-accent px-4 py-2 text-sm font-bold text-white shadow-lg">
              Up to 30% off
            </div>
          </div>
        </div>
      </section>

      {/* ---------------- SHOP BY CATEGORY ---------------- */}
      <section className="py-20">
        <div className="container-x">
          <div className="mb-10 flex items-end justify-between gap-4">
            <div>
              <p className="eyebrow">Browse</p>
              <h2 className="mt-2 text-3xl font-semibold md:text-4xl">Shop by category</h2>
            </div>
            <Link href="/shop" className="hidden items-center gap-1 text-sm font-semibold text-brand-600 hover:underline sm:flex">
              All categories <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4 lg:gap-6">
            {categories.map((c) => {
              const Icon = catIcons[c.icon];
              return (
                <Link key={c.slug} href="/shop"
                  className={`group relative flex aspect-[4/5] flex-col justify-end overflow-hidden rounded-2xl bg-gradient-to-br p-5 ${c.tone}`}>
                  <Icon className="absolute right-5 top-5 h-20 w-20 text-white/60 transition duration-500 group-hover:-translate-y-1 group-hover:scale-110 group-hover:rotate-6" strokeWidth={1} />
                  <div className="relative">
                    <h3 className="text-xl font-semibold">{c.name}</h3>
                    <p className="mt-1 flex items-center gap-1 text-sm text-ink/70">
                      {c.count} items
                      <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* ---------------- TRENDING ---------------- */}
      <section className="pb-20">
        <div className="container-x">
          <div className="mb-10 flex items-end justify-between gap-4">
            <div>
              <p className="eyebrow">Handpicked</p>
              <h2 className="mt-2 text-3xl font-semibold md:text-4xl">Trending now</h2>
            </div>
            <Link href="/shop" className="flex items-center gap-1 text-sm font-semibold text-brand-600 hover:underline">
              View all <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-x-4 gap-y-10 lg:grid-cols-4 lg:gap-x-6">
            {products.slice(0, 4).map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
        </div>
      </section>

      {/* ---------------- PROMO BANNER ---------------- */}
      <section className="pb-20">
        <div className="container-x">
          <div className="relative overflow-hidden rounded-3xl bg-brand-900 px-8 py-14 text-white md:px-16 md:py-20">
            <div className="absolute -right-16 -top-16 h-72 w-72 rounded-full bg-brand-500/40 blur-3xl" />
            <div className="absolute -bottom-20 left-1/3 h-72 w-72 rounded-full bg-gold/20 blur-3xl" />
            <div className="relative grid items-center gap-8 md:grid-cols-2">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-gold">Limited time</p>
                <h2 className="mt-3 text-4xl font-semibold leading-tight md:text-5xl">
                  Season sale.<br />Up to <span className="italic text-gold">30% off.</span>
                </h2>
                <p className="mt-4 max-w-md text-white/70">
                  Refresh your wardrobe and home with our biggest sale of the year. While stocks last.
                </p>
                <Link href="/shop" className="btn-light mt-8 px-8 py-4">Shop the sale <ArrowRight className="h-4 w-4" /></Link>
              </div>
              <div className="grid grid-cols-4 gap-3 text-center md:justify-self-end">
                {[['02', 'Days'], ['14', 'Hours'], ['36', 'Mins'], ['09', 'Secs']].map(([n, l]) => (
                  <div key={l} className="rounded-2xl bg-white/10 px-3 py-5 ring-1 ring-white/10 backdrop-blur md:px-5">
                    <p className="font-display text-3xl font-semibold md:text-4xl">{n}</p>
                    <p className="mt-1 text-[11px] uppercase tracking-wider text-white/60">{l}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ---------------- NEW ARRIVALS ---------------- */}
      <section className="pb-20">
        <div className="container-x">
          <div className="mb-10 flex items-end justify-between gap-4">
            <div>
              <p className="eyebrow">Just landed</p>
              <h2 className="mt-2 text-3xl font-semibold md:text-4xl">New arrivals</h2>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-x-4 gap-y-10 lg:grid-cols-4 lg:gap-x-6">
            {products.slice(4, 8).map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
        </div>
      </section>

      {/* ---------------- TESTIMONIALS ---------------- */}
      <section className="bg-sand py-20">
        <div className="container-x">
          <div className="mx-auto mb-12 max-w-xl text-center">
            <p className="eyebrow">Loved by customers</p>
            <h2 className="mt-2 text-3xl font-semibold md:text-4xl">What people are saying</h2>
          </div>
          <div className="grid gap-6 md:grid-cols-3">
            {reviews.map((r) => (
              <figure key={r.name} className="card p-8">
                <Quote className="h-8 w-8 text-brand-100" fill="currentColor" />
                <div className="mt-4 flex">
                  {[1, 2, 3, 4, 5].map((i) => <Star key={i} className="h-4 w-4 fill-gold text-gold" />)}
                </div>
                <blockquote className="mt-4 leading-relaxed text-ink-soft">{r.text}</blockquote>
                <figcaption className="mt-6 flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-600 text-sm font-semibold text-white">{r.name[0]}</span>
                  <span>
                    <span className="block text-sm font-semibold">{r.name}</span>
                    <span className="block text-xs text-ink-mute">{r.role}</span>
                  </span>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
