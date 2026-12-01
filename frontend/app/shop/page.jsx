import { SlidersHorizontal, ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react';
import PageHeader from '@/components/ui/PageHeader';
import ProductCard from '@/components/ui/ProductCard';
import { products } from '@/lib/products';

const cats = [
  ['All products', 8, true],
  ['Clothing', 2, false],
  ['Electronics', 2, false],
  ['Home & Living', 2, false],
  ['Accessories', 2, false],
];

export default function ShopPage() {
  return (
    <>
      <PageHeader
        title="All products"
        subtitle="Everything you need, curated for quality and built to last."
        crumbs={[{ label: 'Shop' }]}
      />

      <div className="container-x py-10">
        <div className="flex flex-col gap-10 lg:flex-row">
          {/* ---------- Filters ---------- */}
          <aside className="w-full flex-shrink-0 lg:w-64">
            <div className="mb-6 flex items-center gap-2 text-sm font-semibold uppercase tracking-wider">
              <SlidersHorizontal className="h-4 w-4" /> Filters
            </div>

            <div className="space-y-8">
              <div>
                <h4 className="mb-4 text-sm font-semibold">Category</h4>
                <ul className="space-y-3 text-sm">
                  {cats.map(([name, n, checked]) => (
                    <li key={name}>
                      <label className="flex cursor-pointer items-center justify-between gap-3 text-ink-soft hover:text-ink">
                        <span className="flex items-center gap-3">
                          <input type="checkbox" defaultChecked={checked} className="h-4 w-4 rounded border-line accent-[#24543f]" />
                          {name}
                        </span>
                        <span className="text-xs text-ink-mute">{n}</span>
                      </label>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="border-t border-line pt-8">
                <h4 className="mb-4 text-sm font-semibold">Price range</h4>
                <input type="range" min="0" max="1000" defaultValue="300" className="w-full accent-[#24543f]" />
                <div className="mt-2 flex justify-between text-xs text-ink-mute">
                  <span>$0</span>
                  <span>$1000+</span>
                </div>
              </div>

              <div className="border-t border-line pt-8">
                <h4 className="mb-4 text-sm font-semibold">Rating</h4>
                <ul className="space-y-3 text-sm text-ink-soft">
                  {['4 stars & up', '3 stars & up'].map((r) => (
                    <li key={r}>
                      <label className="flex cursor-pointer items-center gap-3 hover:text-ink">
                        <input type="radio" name="rating" className="h-4 w-4 accent-[#24543f]" /> {r}
                      </label>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="border-t border-line pt-8">
                <label className="flex cursor-pointer items-center justify-between text-sm font-semibold">
                  On sale only
                  <input type="checkbox" className="h-4 w-4 accent-[#24543f]" />
                </label>
              </div>
            </div>
          </aside>

          {/* ---------- Grid ---------- */}
          <div className="min-w-0 flex-grow">
            <div className="mb-8 flex items-center justify-between gap-4 border-b border-line pb-5">
              <p className="text-sm text-ink-soft">Showing <strong className="text-ink">{products.length}</strong> products</p>
              <div className="relative">
                <select className="cursor-pointer appearance-none rounded-full border border-line bg-white py-2.5 pl-4 pr-10 text-sm font-medium outline-none transition focus:border-brand-500 focus:ring-4 focus:ring-brand-500/10">
                  <option>Sort by: Featured</option>
                  <option>Price: Low to High</option>
                  <option>Price: High to Low</option>
                  <option>Top rated</option>
                </select>
                <ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-mute" />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-x-4 gap-y-10 xl:grid-cols-3 lg:gap-x-6">
              {products.map((p) => <ProductCard key={p.id} product={p} />)}
            </div>

            {/* Pagination */}
            <nav className="mt-14 flex items-center justify-center gap-2 text-sm font-medium" aria-label="Pagination">
              <button className="flex h-10 w-10 items-center justify-center rounded-full border border-line text-ink-mute" aria-label="Previous page"><ChevronLeft className="h-4 w-4" /></button>
              {[1, 2, 3].map((n) => (
                <button key={n} className={`h-10 w-10 rounded-full transition ${n === 1 ? 'bg-ink text-white' : 'hover:bg-sand'}`}>{n}</button>
              ))}
              <button className="flex h-10 w-10 items-center justify-center rounded-full border border-line transition hover:bg-sand" aria-label="Next page"><ChevronRight className="h-4 w-4" /></button>
            </nav>
          </div>
        </div>
      </div>
    </>
  );
}
