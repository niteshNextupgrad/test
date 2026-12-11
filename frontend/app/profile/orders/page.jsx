'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { ChevronRight, RefreshCw, ShoppingBag } from 'lucide-react';
import PageHeader from '@/components/ui/PageHeader';
import AccountSidebar from '@/components/ui/AccountSidebar';
import ProductImage from '@/components/ui/ProductImage';
import { getMyOrders } from '@/services/api';

const money = (value) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 }).format(Number(value) || 0);
const statusStyle = {
  PENDING: 'bg-amber-50 text-amber-700', CONFIRMED: 'bg-blue-50 text-blue-700',
  PROCESSING: 'bg-cyan-50 text-cyan-700', PACKED: 'bg-indigo-50 text-indigo-700',
  SHIPPED: 'bg-indigo-50 text-indigo-700', OUT_FOR_DELIVERY: 'bg-orange-50 text-orange-700', DELIVERED: 'bg-brand-50 text-brand-700',
  CANCELLED: 'bg-red-50 text-red-700',
};

export default function OrderHistoryPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadOrders = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const response = await getMyOrders();
      if (!response?.success) throw new Error(response?.message || 'Could not load your orders');
      setOrders(Array.isArray(response.data) ? response.data : []);
    } catch (err) { setError(err.response?.data?.message || err.message || 'Unable to load orders'); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { loadOrders(); }, [loadOrders]);

  return <>
    <PageHeader title="My orders" crumbs={[{ label: 'Account', href: '/profile' }, { label: 'Orders' }]} />
    <div className="container-x py-10"><div className="flex flex-col gap-8 md:flex-row"><AccountSidebar active="/profile/orders" />
      <div className="min-w-0 flex-grow space-y-6">
        {loading ? <div className="card p-10 text-center text-sm text-ink-soft">Loading your orders...</div> : error ? <div className="card flex flex-col items-center gap-4 p-10 text-center"><p className="text-sm text-red-600">{error}</p><button onClick={loadOrders} className="btn-outline"><RefreshCw className="h-4 w-4"/>Try again</button></div> : orders.length === 0 ? <div className="card p-12 text-center"><ShoppingBag className="mx-auto h-10 w-10 text-ink-mute"/><h2 className="mt-4 text-xl font-semibold">No orders yet</h2><p className="mt-2 text-sm text-ink-soft">Your completed purchases will appear here.</p><Link href="/shop" className="btn-primary mt-6">Start shopping</Link></div> : orders.map((order) => {
          const items = order.orderItems || [];
          const status = String(order.orderStatus || 'PENDING').toUpperCase();
          const isDelivered = status !== 'CANCELLED' && !order.isCancelled && (status === 'DELIVERED' || order.isDelivered === true || Boolean(order.deliveredAt));
          return <article key={order._id} className="card overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line bg-sand/50 px-5 py-4 sm:px-6">
              <div><p className="text-xs text-ink-mute">Order number</p><p className="font-semibold">#{String(order._id).slice(-8).toUpperCase()}</p></div>
              <div><p className="text-xs text-ink-mute">Date placed</p><p className="font-semibold">{new Date(order.createdAt).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</p></div>
              <div><p className="text-xs text-ink-mute">Total</p><p className="font-semibold">{money(order.totalPrice)}</p></div>
              <span className={`rounded-full px-3 py-1 text-xs font-semibold ${statusStyle[status] || 'bg-gray-100 text-gray-600'}`}>{String(status).replaceAll('_', ' ')}</span>
            </div>
            <div className="flex flex-col justify-between gap-5 p-5 sm:flex-row sm:items-center sm:p-6">
              <div className="flex min-w-0 items-center gap-4"><div className="flex -space-x-4">{items.slice(0, 4).map((item, index) => <div key={`${item.productId}-${index}`} className="h-16 w-14 overflow-hidden rounded-xl ring-2 ring-white"><ProductImage product={{ image: item.variant?.images?.[0] || item.image, name: item.name, tone: 'from-[#e9e4dc] to-[#c8c0b3]' }} iconSize="w-6 h-6"/></div>)}</div>
                <div className="min-w-0"><h3 className="font-semibold">{items[0]?.name || 'Order items'}{items.length > 1 ? ` + ${items.length - 1} more` : ''}</h3><p className="mt-1 text-sm text-ink-mute">{items.reduce((sum, item) => sum + Number(item.quantity || 0), 0)} item(s) · {order.paymentMethod === 'ONLINE' ? (order.isPaid ? 'Paid online' : 'Online payment pending') : 'Cash on delivery'}</p></div>
              </div>
              <div className="flex shrink-0 flex-wrap items-center gap-4">
                {isDelivered && <Link href={`/profile/orders/${order._id}#review-products`} className="text-sm font-semibold text-brand-700 hover:underline">Rate &amp; review</Link>}
                <Link href={`/profile/orders/${order._id}`} className="inline-flex items-center gap-1 text-sm font-semibold text-brand-600 hover:underline">View details <ChevronRight className="h-4 w-4"/></Link>
              </div>
            </div>
          </article>;
        })}
      </div>
    </div></div>
  </>;
}
