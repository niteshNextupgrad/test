import Link from 'next/link';
import { ChevronRight } from 'lucide-react';

/** Breadcrumb + title strip used at the top of inner pages. */
export default function PageHeader({ title, subtitle, crumbs = [] }) {
  return (
    <div className="border-b border-line bg-sand/60">
      <div className="container-x py-2 md:py-2 gap-0">
        <nav className="mb-2 flex items-center gap-1.5 text-xs text-ink-mute">
          <Link href="/" className="hover:text-ink">Home</Link>
          {crumbs.map((c) => (
            <span key={c.label} className="flex items-center gap-1.5">
              <ChevronRight className="h-3 w-3" />
              {c.href ? <Link href={c.href} className="hover:text-ink">{c.label}</Link> : <span className="text-ink">{c.label}</span>}
            </span>
          ))}
        </nav>
        <h1 className="text-2xl font-semibold md:text-3xl">{title}</h1>
        {subtitle && <p className="mt-1 max-w-lg text-ink-soft">{subtitle}</p>}
      </div>
    </div>
  );
}
