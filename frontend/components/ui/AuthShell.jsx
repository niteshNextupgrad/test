import { Check, ShieldCheck, PackageCheck, Heart } from 'lucide-react';
export default function AuthShell({ heading, points, children }) {
  return (
    <div className="grid min-h-[calc(100vh-10rem)] lg:grid-cols-2">
      <div className="relative hidden bg-[#0f2a1f] p-14 text-white dark:border-r dark:border-line dark:bg-[#0b120e] lg:block">
        {/* Decorative blurred circles (clipped here so the panel itself can use sticky) */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute -right-24 -top-24 h-96 w-96 rounded-full bg-brand-500/40 blur-3xl" />
          <div className="absolute -bottom-24 -left-16 h-96 w-96 rounded-full bg-gold/20 blur-3xl" />
        </div>

        {/* All content stays together and follows the scroll on tall forms */}
        <div className="relative space-y-12 lg:sticky lg:top-32">
          <div>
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

          <div className="grid gap-3">
            {[[ShieldCheck, 'Secure account access'], [PackageCheck, 'Order history in one place'], [Heart, 'Save your favourite products']].map(([Icon, label]) => (
              <div key={label} className="flex items-center gap-3 rounded-xl bg-white/10 p-4 ring-1 ring-white/10">
                <Icon className="h-5 w-5 text-gold" />
                <span className="text-sm text-white/80">{label}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="flex items-center justify-center px-4 py-12 sm:px-8">
        <div className="w-full max-w-md">{children}</div>
      </div>
    </div>
  );
}