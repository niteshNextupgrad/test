'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft, CalendarClock, CheckCircle2, Clock3, MapPin, Package, PackageCheck, RefreshCw, ShieldCheck, Truck } from 'lucide-react';
import { toast } from 'sonner';
import PageHeader from '@/components/ui/PageHeader';
import AccountSidebar from '@/components/ui/AccountSidebar';
import ProductImage from '@/components/ui/ProductImage';
import { cancelOrder, getOrderById } from '@/services/api';

const money = (value) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 }).format(Number(value) || 0);
const labels = { PENDING: 'Order placed', CONFIRMED: 'Order confirmed', PROCESSING: 'Processing', PACKED: 'Packed', SHIPPED: 'Shipped', OUT_FOR_DELIVERY: 'Out for delivery', DELIVERED: 'Delivered', CANCELLED: 'Cancelled' };
const statusIcon = { PENDING: Clock3, CONFIRMED: CheckCircle2, PROCESSING: Package, PACKED: PackageCheck, SHIPPED: Truck, OUT_FOR_DELIVERY: Truck, DELIVERED: CheckCircle2, CANCELLED: Clock3 };
const dateTime = (value) => value ? new Date(value).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }) : 'Waiting for update';
const fallbackTimes = (order) => [
  ['PENDING', order.createdAt], ['CONFIRMED', order.confirmedAt], ['PROCESSING', order.processingAt],
  ['PACKED', order.packedAt], ['SHIPPED', order.shippedAt], ['OUT_FOR_DELIVERY', order.outForDeliveryAt],
  ['DELIVERED', order.deliveredAt], ['CANCELLED', order.cancelledAt],
].filter(([, date]) => date).map(([status, changedAt]) => ({ status, changedAt }));

export default function CustomerOrderDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const id = params?.id;
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [cancelling, setCancelling] = useState(false);

  const load = useCallback(async () => {
    if (!id) return;
    setLoading(true); setError('');
    try {
      const response = await getOrderById(id);
      if (!response?.success || !response.data) throw new Error(response?.message || 'Unable to load this order');
      setOrder(response.data);
    } catch (err) { setError(err?.response?.data?.message || err.message || 'Unable to load order details'); }
    finally { setLoading(false); }
  }, [id]);

  useEffect(() => { load(); }, [load]);

  const handleCancel = async () => {
    if (!order?._id || !window.confirm('Cancel this order?')) return;
    setCancelling(true);
    try {
      const response = await cancelOrder(order._id);
      if (!response?.success) throw new Error(response?.message || 'Order could not be cancelled');
      toast.success('Order cancelled');
      await load();
    } catch (err) { toast.error(err?.response?.data?.message || err.message || 'Unable to cancel order'); }
    finally { setCancelling(false); }
  };

  const timeline = order?.statusTimeline?.length ? order.statusTimeline : (order ? fallbackTimes(order) : []);
  const canCancel = order && !['CANCELLED', 'SHIPPED', 'OUT_FOR_DELIVERY', 'DELIVERED'].includes(order.orderStatus) && !order.isPaid;

  return <>
    <PageHeader title="Order details" crumbs={[{ label: 'Account', href: '/profile' }, { label: 'My orders', href: '/profile/orders' }, { label: 'Details' }]} />
    <div className="container-x py-8 sm:py-10">
      <div className="flex flex-col gap-6 xl:flex-row xl:items-start">
        <AccountSidebar active="/profile/orders" />
        <div className="min-w-0 flex-1 space-y-5">
          <Link href="/profile/orders" className="inline-flex items-center gap-2 text-sm font-semibold text-brand-700 hover:underline"><ArrowLeft size={15}/> Back to orders</Link>
          {loading ? <div className="rounded-2xl border border-line bg-white p-12 text-center text-sm text-ink-mute">Loading order details…</div> : error ? <div className="rounded-2xl border border-line bg-white p-10 text-center"><p className="text-sm text-red-600">{error}</p><button onClick={load} className="btn-outline mt-4"><RefreshCw size={15}/> Try again</button></div> : order && <>
            <section className="rounded-2xl border border-line bg-white p-5 shadow-sm sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-4"><div><p className="text-xs font-semibold uppercase tracking-wider text-brand-700">Order tracking</p><h1 className="mt-1 text-xl font-bold sm:text-2xl">#{String(order._id).slice(-8).toUpperCase()}</h1><p className="mt-1 text-xs text-ink-mute">Placed {dateTime(order.createdAt)}</p></div><span className={`rounded-full px-3 py-1.5 text-xs font-bold ${order.orderStatus === 'DELIVERED' ? 'bg-emerald-50 text-emerald-700' : order.orderStatus === 'CANCELLED' ? 'bg-rose-50 text-rose-700' : 'bg-amber-50 text-amber-700'}`}>{labels[order.orderStatus] || order.orderStatus}</span></div>
              <div className="mt-6 grid gap-3 sm:grid-cols-3"><div className="rounded-xl bg-sand/70 p-4"><p className="text-xs text-ink-mute">Order total</p><p className="mt-1 text-lg font-bold">{money(order.totalPrice)}</p></div><div className="rounded-xl bg-sand/70 p-4"><p className="text-xs text-ink-mute">Payment</p><p className="mt-1 text-sm font-bold">{order.paymentMethod === 'ONLINE' ? (order.isPaid ? 'Paid online' : 'Payment pending') : 'Cash on delivery'}</p></div><div className="rounded-xl bg-sand/70 p-4"><p className="text-xs text-ink-mute">Items</p><p className="mt-1 text-sm font-bold">{(order.orderItems || []).reduce((sum, item) => sum + Number(item.quantity || 0), 0)} item(s)</p></div></div>
            </section>

            <section className="rounded-2xl border border-line bg-white p-5 shadow-sm sm:p-6"><div className="flex items-center justify-between gap-3"><div><p className="text-xs font-semibold uppercase tracking-wider text-brand-700">Shipment progress</p><h2 className="mt-1 text-lg font-semibold">Order timeline</h2></div><CalendarClock size={20} className="text-ink-mute"/></div>
              <div className="mt-6">{timeline.length ? <ol className="space-y-0">{timeline.map((entry, index) => { const Icon = statusIcon[entry.status] || CheckCircle2; return <li key={`${entry.status}-${entry.changedAt || index}`} className="relative flex gap-4 pb-6 last:pb-0"><div className="relative flex w-9 shrink-0 justify-center"><span className={`z-10 grid h-9 w-9 place-items-center rounded-full ${entry.status === 'CANCELLED' ? 'bg-rose-100 text-rose-700' : 'bg-emerald-100 text-emerald-700'}`}><Icon size={17}/></span>{index < timeline.length - 1 && <span className="absolute top-9 h-full w-px bg-line"/>}</div><div className="min-w-0 flex-1 pt-1"><p className="text-sm font-semibold">{labels[entry.status] || entry.status}</p><p className="mt-1 text-xs text-ink-mute">{dateTime(entry.changedAt)}</p>{entry.note && <p className="mt-1 text-xs leading-5 text-ink-soft">{entry.note}</p>}</div></li>; })}</ol> : <p className="text-sm text-ink-mute">Tracking updates will appear here once your order is processed.</p>}</div>
            </section>

            <section className="rounded-2xl border border-line bg-white p-5 shadow-sm sm:p-6"><h2 className="text-lg font-semibold">Items in this order</h2><div className="mt-4 divide-y divide-line">{(order.orderItems || []).map((item, index) => <div key={`${item.productId}-${index}`} className="flex gap-4 py-4 first:pt-0 last:pb-0"><div className="h-20 w-16 shrink-0 overflow-hidden rounded-xl bg-sand"><ProductImage product={{ image: item.variant?.images?.[0] || item.image, name: item.name, tone: 'from-[#e9e4dc] to-[#c8c0b3]' }} iconSize="w-6 h-6"/></div><div className="min-w-0 flex-1"><p className="text-sm font-semibold">{item.name}</p><p className="mt-1 text-xs text-ink-mute">{[item.variant?.color, item.variant?.size, item.variant?.material, [item.variant?.value, item.variant?.unit].filter(Boolean).join(' ')].filter(Boolean).join(' · ') || 'Standard option'} · Qty {item.quantity}</p>{item.variant?.sku && <p className="mt-1 text-[10px] text-ink-mute">SKU: {item.variant.sku}</p>}</div><p className="shrink-0 text-sm font-bold">{money(Number(item.price) * Number(item.quantity))}</p></div>)}</div>
            </section>

            <section className="grid gap-4 md:grid-cols-2"><div className="rounded-2xl border border-line bg-white p-5"><div className="flex items-center gap-2"><MapPin size={17} className="text-brand-700"/><h2 className="font-semibold">Delivery address</h2></div><p className="mt-3 text-sm font-semibold">{order.shippingAddress?.firstName} {order.shippingAddress?.lastName}</p><p className="mt-1 text-sm leading-6 text-ink-soft">{[order.shippingAddress?.address, order.shippingAddress?.city, order.shippingAddress?.state, order.shippingAddress?.postalCode, order.shippingAddress?.country].filter(Boolean).join(', ')}</p><p className="mt-2 text-xs text-ink-mute">{order.shippingAddress?.phone}</p></div><div className="rounded-2xl border border-line bg-white p-5"><div className="flex items-center gap-2"><ShieldCheck size={17} className="text-brand-700"/><h2 className="font-semibold">Payment summary</h2></div><dl className="mt-3 space-y-2 text-sm"><div className="flex justify-between"><dt className="text-ink-mute">Items</dt><dd>{money(order.itemsPrice)}</dd></div><div className="flex justify-between"><dt className="text-ink-mute">Discount</dt><dd>- {money(order.discountPrice)}</dd></div><div className="flex justify-between"><dt className="text-ink-mute">Shipping</dt><dd>{Number(order.shippingPrice) ? money(order.shippingPrice) : 'Free'}</dd></div><div className="flex justify-between border-t border-line pt-3 font-bold"><dt>Total</dt><dd>{money(order.totalPrice)}</dd></div></dl></div></section>
            {canCancel && <div className="flex justify-end"><button type="button" onClick={handleCancel} disabled={cancelling} className="rounded-xl border border-rose-200 px-4 py-2.5 text-sm font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-50">{cancelling ? 'Cancelling…' : 'Cancel order'}</button></div>}
          </>}
        </div>
      </div>
    </div>
  </>;
}
