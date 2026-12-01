import Link from 'next/link';
import { ChevronRight, Check, Truck } from 'lucide-react';
import PageHeader from '@/components/ui/PageHeader';
import AccountSidebar from '@/components/ui/AccountSidebar';
import ProductImage from '@/components/ui/ProductImage';
import { getProduct } from '@/lib/products';

const statusStyle = {
  Delivered: 'bg-brand-50 text-brand-700',
  'In transit': 'bg-amber-50 text-amber-700',
};

const orders = [
  { no: '#ORD-2023-1042', date: 'Oct 24, 2023', total: '$371.80', status: 'Delivered', ids: [1, 2], title: 'Heritage Wool Overcoat + 1 more', meta: 'Size M · 2 items', link: '1042', step: 3 },
  { no: '#ORD-2023-1023', date: 'Oct 12, 2023', total: '$79.00', status: 'In transit', ids: [3], title: 'Linen Table Lamp', meta: 'Qty 1', link: '1023', step: 2 },
];

const stages = ['Placed', 'Shipped', 'Delivered'];

export default function OrderHistoryPage() {
  return (
    <>
      <PageHeader title="My orders" crumbs={[{ label: 'Account', href: '/profile' }, { label: 'Orders' }]} />
      <div className="container-x py-10">
        <div className="flex flex-col gap-8 md:flex-row">
          <AccountSidebar active="/profile/orders" />

          <div className="min-w-0 flex-grow space-y-6">
            {orders.map((o) => (
              <div key={o.no} className="card overflow-hidden">
                <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-3 border-b border-line bg-sand/50 px-5 py-4 text-sm sm:px-6">
                  <div><p className="text-xs text-ink-mute">Order number</p><p className="font-semibold">{o.no}</p></div>
                  <div><p className="text-xs text-ink-mute">Date placed</p><p className="font-semibold">{o.date}</p></div>
                  <div><p className="text-xs text-ink-mute">Total</p><p className="font-semibold">{o.total}</p></div>
                  <span className={`rounded-full px-3 py-1 text-xs font-semibold ${statusStyle[o.status]}`}>{o.status}</span>
                </div>

                <div className="p-5 sm:p-6">
                  <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
                    <div className="flex items-center gap-4">
                      <div className="flex -space-x-4">
                        {o.ids.map((id) => (
                          <div key={id} className="h-16 w-14 overflow-hidden rounded-xl ring-2 ring-white"><ProductImage product={getProduct(id)} iconSize="w-6 h-6" /></div>
                        ))}
                      </div>
                      <div>
                        <h4 className="font-sans font-semibold">{o.title}</h4>
                        <p className="text-sm text-ink-mute">{o.meta}</p>
                      </div>
                    </div>
                    <Link href={`/profile/orders/${o.link}`} className="inline-flex items-center gap-1 text-sm font-semibold text-brand-600 hover:underline">
                      View details <ChevronRight className="h-4 w-4" />
                    </Link>
                  </div>

                  {/* Progress tracker */}
                  <ol className="mt-6 flex items-center">
                    {stages.map((s, i) => {
                      const done = i < o.step;
                      return (
                        <li key={s} className="flex flex-1 items-center last:flex-none">
                          <span className="flex items-center gap-2 text-xs font-medium">
                            <span className={`flex h-6 w-6 items-center justify-center rounded-full ${done ? 'bg-brand-600 text-white' : 'bg-sand text-ink-mute'}`}>
                              {done ? <Check className="h-3.5 w-3.5" strokeWidth={3} /> : i === 2 ? <Truck className="h-3 w-3" /> : null}
                            </span>
                            <span className={done ? 'text-ink' : 'text-ink-mute'}>{s}</span>
                          </span>
                          {i < stages.length - 1 && <span className={`mx-3 h-px flex-1 ${i < o.step - 1 ? 'bg-brand-600' : 'bg-line'}`} />}
                        </li>
                      );
                    })}
                  </ol>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}
