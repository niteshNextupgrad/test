import Link from 'next/link';
import { Globe, Users, Award, Leaf, ShieldCheck, Heart, ArrowRight } from 'lucide-react';
import PageHeader from '@/components/ui/PageHeader';

const stats = [
  { icon: Globe, value: '50+', label: 'Countries shipped to' },
  { icon: Users, value: '100k+', label: 'Happy customers' },
  { icon: Award, value: '10 yrs', label: 'Of industry experience' },
];

const values = [
  { icon: Leaf, title: 'Sustainably sourced', text: 'We partner with manufacturers who share our commitment to ethical, low-impact practices.' },
  { icon: ShieldCheck, title: 'Built to last', text: 'Every product passes multiple quality checks so you buy once and enjoy for years.' },
  { icon: Heart, title: 'Customer first', text: 'Friendly support, easy returns and honest pricing. Always.' },
];

export default function AboutPage() {
  return (
    <>
      <PageHeader
        title="Our story"
        subtitle="We started with a simple mission: high-quality, durable products that elevate your everyday life without breaking the bank."
        crumbs={[{ label: 'About' }]}
      />

      {/* Story */}
      <section className="container-x py-20">
        <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-20">
          <div className="relative aspect-[4/3] overflow-hidden rounded-3xl bg-gradient-to-br from-[#e9dccb] via-[#d8c4a8] to-[#9fbbad]">
            <div className="absolute -right-10 -top-10 h-56 w-56 rounded-full bg-white/30 blur-2xl" />
            <p className="absolute bottom-8 left-8 font-display text-6xl font-semibold italic text-white/80 md:text-7xl">Since 2016</p>
          </div>
          <div>
            <p className="eyebrow">Who we are</p>
            <h2 className="mt-2 text-3xl font-semibold md:text-4xl">Quality over everything</h2>
            <p className="mt-5 leading-relaxed text-ink-soft">
              We believe the things you use every day should be made to last. That&apos;s why we carefully source our materials and partner with manufacturers who share our commitment to sustainability and ethical practices.
            </p>
            <p className="mt-4 leading-relaxed text-ink-soft">
              Whether you&apos;re shopping for your home, upgrading your wardrobe, or looking for the perfect gift, our curated selection ensures you&apos;re getting the best. Thank you for choosing MyStore.
            </p>
            <Link href="/shop" className="btn-primary mt-8">Explore the shop <ArrowRight className="h-4 w-4" /></Link>
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="bg-brand-900 py-16 text-white">
        <div className="container-x grid gap-10 text-center md:grid-cols-3">
          {stats.map(({ icon: Icon, value, label }) => (
            <div key={label}>
              <Icon className="mx-auto h-8 w-8 text-gold" strokeWidth={1.5} />
              <p className="mt-4 font-display text-5xl font-semibold">{value}</p>
              <p className="mt-2 text-sm text-white/65">{label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Values */}
      <section className="container-x py-20">
        <div className="mx-auto mb-12 max-w-xl text-center">
          <p className="eyebrow">What we stand for</p>
          <h2 className="mt-2 text-3xl font-semibold md:text-4xl">Our values</h2>
        </div>
        <div className="grid gap-6 md:grid-cols-3">
          {values.map(({ icon: Icon, title, text }) => (
            <div key={title} className="card p-8 transition hover:-translate-y-1 hover:shadow-lg">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-50 text-brand-600"><Icon className="h-6 w-6" /></span>
              <h3 className="mt-6 text-xl font-semibold">{title}</h3>
              <p className="mt-3 text-sm leading-relaxed text-ink-soft">{text}</p>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
