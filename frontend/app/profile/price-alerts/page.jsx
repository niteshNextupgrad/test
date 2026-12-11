'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Bell, Trash2, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import PageHeader from '@/components/ui/PageHeader';
import AccountSidebar from '@/components/ui/AccountSidebar';
import { deleteMyPriceAlert, getMyPriceAlerts } from '@/services/api';
const money = (value) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(Number(value) || 0);
export default function PriceAlertsPage() {
  const [items, setItems] = useState([]); const [loading, setLoading] = useState(true);
  const load = useCallback(async () => { setLoading(true); try { const r = await getMyPriceAlerts(); if (!r?.success) throw new Error(r?.message || 'Could not load alerts'); setItems(r.data || []); } catch (e) { toast.error(e.response?.data?.message || e.message); } finally { setLoading(false); } }, []);
  useEffect(() => { load(); }, [load]);
  const remove = async (id) => { try { const r = await deleteMyPriceAlert(id); if (!r?.success) throw new Error(r?.message || 'Could not remove alert'); setItems((old) => old.filter((x) => x._id !== id)); toast.success('Price alert removed'); } catch (e) { toast.error(e.response?.data?.message || e.message); } };
  return <><PageHeader title="Price alerts" subtitle="Manage products you are waiting to buy at a lower price." crumbs={[{ label: 'Account', href: '/profile' }, { label: 'Price alerts' }]} /><main className="container-x py-10"><div className="flex flex-col gap-8 md:flex-row"><AccountSidebar active="/profile/price-alerts"/><section className="min-w-0 flex-1">{loading ? <p className="card p-8">Loading price alerts…</p> : !items.length ? <div className="card p-10 text-center"><Bell className="mx-auto h-8 w-8 text-ink-mute"/><h2 className="mt-3 text-lg font-semibold">No active price alerts</h2><p className="mt-1 text-sm text-ink-mute">Set a target price from any product detail page.</p><Link href="/shop" className="btn-primary mt-5 inline-flex">Explore products</Link></div> : <div className="space-y-3">{items.map((item) => <article key={item._id} className="card flex items-center gap-4 p-4"><img src={item.product?.images?.[0] || '/placeholder.png'} alt="" className="h-20 w-16 rounded-lg bg-sand object-cover"/><div className="min-w-0 flex-1"><Link href={`/product/${item.product?._id}`} className="font-semibold hover:text-brand-700">{item.product?.name || 'Unavailable product'}</Link><p className="mt-1 text-sm text-ink-soft">Target: {money(item.targetPrice)} · Current: {money(item.product?.discountedPrice || item.product?.price)}</p><p className="mt-1 text-xs text-ink-mute">{item.notifiedAt ? `Last notified ${new Date(item.notifiedAt).toLocaleDateString('en-IN')}` : 'Waiting for target price'}</p></div><button onClick={() => remove(item._id)} className="rounded-lg p-2 text-red-600 hover:bg-red-50" aria-label="Remove price alert"><Trash2 size={18}/></button></article>)}</div>}</section></div></main></>;
}
