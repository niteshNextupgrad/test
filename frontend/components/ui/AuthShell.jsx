import { Star, Check } from 'lucide-react';

/** Split-screen wrapper: brand panel on the left (desktop), form on the right. */
export default function AuthShell({ heading, points, children }) {
  return (
    <div className="grid min-h-[calc(100vh-10rem)] lg:grid-cols-2">
      <div className="relative hidden overflow-hidden bg-brand-900 p-14 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="absolute -right-24 -top-24 h-96 w-96 rounded-full bg-brand-500/40 blur-3xl" />
        <div className="absolute -bottom-24 -left-16 h-96 w-96 rounded-full bg-gold/20 blur-3xl" />

        <div className="relative">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-gold">MyStore members</p>
          <h2 className="mt-4 max-w-md text-4xl font-semibold leading-tight xl:text-5xl">{heading}</h2>
          <ul className="mt-8 space-y-4">
            {points.map((p) => (
              <li key={p} className="flex items-center gap-3 text-white/80">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white/15"><Check className="h-3.5 w-3.5" strokeWidth={3} /></span>
                {p}
              </li>
            ))}
          </ul>
        </div>

        <figure className="relative rounded-2xl bg-white/10 p-6 ring-1 ring-white/10 backdrop-blur mt-3">
          <div className="flex">{[1, 2, 3, 4, 5].map((i) => <Star key={i} className="h-4 w-4 fill-gold text-gold" />)}</div>
          <blockquote className="mt-3 leading-relaxed text-white/85">
            &ldquo;Fast delivery, beautiful quality, and checkout takes seconds. My go-to store now.&rdquo;
          </blockquote>
          <figcaption className="mt-3 text-sm text-white/60">Sarah M., verified buyer</figcaption>
        </figure>
      </div>

      <div className="flex items-center justify-center px-4 py-12 sm:px-8">
        <div className="w-full max-w-md">{children}</div>
      </div>
    </div>
  );
}
