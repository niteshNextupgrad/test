'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { ChevronLeft, ChevronRight, History } from 'lucide-react';
import { toast } from 'sonner';
import PageHeader from '@/components/ui/PageHeader';
import { getAdminInventoryMovements } from '@/services/api';
const labels = { ADJUSTMENT: 'Manual adjustment', ORDER_RESERVED: 'Order reserved', ORDER_RELEASED: 'Order cancelled / released', RETURN_RESTOCKED: 'Return restocked' };
export default function InventoryHistoryPage() {
    const [items, setItems] = useState([]),
        [type, setType] = useState(''),
        [page, setPage] = useState(1),
        [pagination, setPagination] = useState({ pages: 1, total: 0 }),
        [loading, setLoading] = useState(true);

    const load = useCallback(async () => { setLoading(true); try { const r = await getAdminInventoryMovements({ page, limit: 25, type }); if (!r?.success) throw new Error(r?.message || 'Unable to load stock history'); setItems(r.data?.items || []); setPagination(r.data?.pagination || { pages: 1, total: 0 }); } catch (e) { toast.error(e.response?.data?.message || e.message); } finally { setLoading(false); } }, [page, type]);
    useEffect(() => { load(); }, [load]);
    
    return <>
        <PageHeader title="Inventory movement history" subtitle="Audit manual stock changes, checkout reservations, cancellations and returned items." crumbs={[{ label: 'Admin', href: '/admin' }, { label: 'Inventory', href: '/admin/inventory' }, { label: 'Movement history' }]} />
        <main className="container-x py-8">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                <Link href="/admin/inventory" className="btn-outline !py-2"><ChevronLeft size={15} />Back to inventory</Link>
                <select value={type} onChange={e => { setType(e.target.value); setPage(1); }} className="field max-w-xs">
                    <option value="">All movement types</option>{Object.entries(labels).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
            </div>
            {loading ? <div className="card p-8">Loading stock history…</div> : !items.length ? <div className="card p-10 text-center">
                <History className="mx-auto text-ink-mute" />
                <p className="mt-3 font-semibold">No inventory movements recorded</p>
                <p className="mt-1 text-sm text-ink-mute">New stock adjustments, orders and returns will appear here.</p>
            </div>
                : <div className="overflow-x-auto rounded-2xl border border-line bg-white">
                    <table className="w-full min-w-[760px] text-left text-sm">
                        <thead className="bg-sand/70">
                            <tr>{['Date', 'Product', 'Movement', 'Change', 'Stock after', 'Reference / note', 'By'].map(x => <th key={x} className="px-4 py-3 font-semibold">{x}</th>)}</tr>
                        </thead>
                        <tbody>
                            {items.map(item => <tr key={item._id} className="border-t border-line">
                                <td className="whitespace-nowrap px-4 py-3 text-xs text-ink-mute">{new Date(item.createdAt).toLocaleString('en-IN')}</td>
                                <td className="px-4 py-3"><p className="font-semibold">{item.product?.name || 'Deleted product'}</p><p className="text-xs text-ink-mute">{item.sku || item.product?.brand || '—'}</p></td>
                                <td className="px-4 py-3">{labels[item.movementType] || item.movementType}</td><td className={`px-4 py-3 font-bold ${item.quantityDelta > 0 ? 'text-emerald-700' : 'text-rose-700'}`}>{item.quantityDelta > 0 ? '+' : ''}{item.quantityDelta}</td>
                                <td className="px-4 py-3">{item.newStock ?? '—'}</td><td className="max-w-xs px-4 py-3"><p className="truncate">{item.note || '—'}</p><p className="text-xs text-ink-mute">{item.reference || ''}</p></td>
                                <td className="px-4 py-3 text-xs">{item.actor?.name || 'System'}</td>
                            </tr>)}
                        </tbody>
                    </table>
                </div>}
            <div className="mt-5 flex items-center justify-between"><span className="text-xs text-ink-mute">{pagination.total || 0} movements · Page {page} of {pagination.pages || 1}</span><div className="flex gap-2"><button disabled={page <= 1} onClick={() => setPage(p => p - 1)} className="btn-outline !py-2 disabled:opacity-40"><ChevronLeft size={15} />Previous</button><button disabled={page >= (pagination.pages || 1)} onClick={() => setPage(p => p + 1)} className="btn-outline !py-2 disabled:opacity-40">Next<ChevronRight size={15} /></button></div></div></main></>;
}
