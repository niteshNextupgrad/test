'use client';
import { useEffect, useState } from 'react';
import { MessageSquare, Star, Flag, Send, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import { getSellerReviews, replyToSellerReview, reportSellerReview } from '@/services/api';
const field = 'w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-emerald-500';
export default function SellerReviews() {
    const [reviews, setReviews] = useState([]),
        [loading, setLoading] = useState(true),
        [rating, setRating] = useState(''),
        [status, setStatus] = useState(''),
        [search, setSearch] = useState(''),
        [page, setPage] = useState(1),
        [limit, setLimit] = useState(10),
        [pagination, setPagination] = useState({ pages: 1, total: 0 }),
        [drafts, setDrafts] = useState({}),
        [busy, setBusy] = useState('');

    const load = async () => {
        setLoading(true);
        try {
            const r = await getSellerReviews({ rating, status, q: search, page, limit });
            setReviews(r.data || []); setPagination(r.pagination || { pages: 1, total: (r.data || []).length });
        }
        catch (e) {
            toast.error(e?.response?.data?.message || 'Could not load reviews');
        } finally { setLoading(false); }
    };

    useEffect(() => { setPage(1); }, [rating, status, search]);
    useEffect(() => { load(); }, [rating, status, search, page, limit]);
    const reply = async (id) => { setBusy(id); try { await replyToSellerReview(id, drafts[id] || ''); toast.success('Seller reply saved'); await load(); } catch (e) { toast.error(e?.response?.data?.message || 'Could not save reply'); } finally { setBusy(''); } };
    const report = async (id) => { const reason = window.prompt('Why are you reporting this review?'); if (!reason?.trim()) return; setBusy(id); try { await reportSellerReview(id, reason); toast.success('Review reported to platform administrators'); await load(); } catch (e) { toast.error(e?.response?.data?.message || 'Could not report review'); } finally { setBusy(''); } };

    return <div className="space-y-6"><div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-widest text-emerald-700">Customer feedback</p><h1 className="mt-1 text-3xl font-bold text-gray-900">Product reviews</h1><p className="mt-1 text-sm text-gray-500">Read feedback, reply to approved reviews, or report content to the platform team.</p></div><button onClick={load} className="inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-sm"><RefreshCw size={15} />Refresh</button></div>
        <div className="flex flex-wrap gap-3 rounded-2xl border bg-white p-4"><input className={field + ' min-w-64 flex-1'} placeholder="Search product, review title or comment…" value={search} onChange={e => setSearch(e.target.value)} /><select className={field + ' max-w-[120px]'} value={limit} onChange={e => { setLimit(Number(e.target.value)); setPage(1); }}><option value={10}>10 / page</option><option value={20}>20 / page</option><option value={50}>50 / page</option></select><select className={field + ' max-w-xs'} value={rating} onChange={e => setRating(e.target.value)}><option value="">All ratings</option>{[5, 4, 3, 2, 1].map(n => <option key={n} value={n}>{n} stars</option>)}</select><select className={field + ' max-w-xs'} value={status} onChange={e => setStatus(e.target.value)}><option value="">All moderation statuses</option><option value="PENDING">Pending</option><option value="APPROVED">Approved</option><option value="REJECTED">Rejected</option></select></div>
        {loading ? <div className="rounded-2xl border bg-white p-12 text-center text-gray-500">Loading reviews…</div> : reviews.length === 0 ? <div className="rounded-2xl border bg-white p-12 text-center"><MessageSquare className="mx-auto text-gray-300" /><p className="mt-3 font-semibold">No reviews found</p><p className="mt-1 text-sm text-gray-500">Customer reviews for your products will appear here.</p></div> : <div className="space-y-4">{reviews.map(review => <article key={review._id} className="rounded-2xl border bg-white p-5"><div className="flex flex-wrap justify-between gap-3"><div><p className="font-semibold text-gray-900">{review.product?.name || 'Product'}</p><p className="text-xs text-gray-500">By {review.user?.name || 'Customer'} · {new Date(review.createdAt).toLocaleDateString()}</p></div><div className="text-right"><div className="flex items-center gap-1 text-amber-500">{Array.from({ length: 5 }, (_, i) => <Star key={i} size={15} fill={i < review.rating ? 'currentColor' : 'none'} />)}</div><span className="mt-1 inline-block rounded-full bg-gray-100 px-2 py-1 text-xs">{review.moderationStatus}</span></div></div><h3 className="mt-4 font-semibold">{review.title || 'Customer review'}</h3><p className="mt-1 whitespace-pre-wrap text-sm text-gray-700">{review.comment}</p>{review.sellerReply && <div className="mt-4 rounded-xl bg-emerald-50 p-3"><p className="text-xs font-bold text-emerald-800">Your response</p><p className="mt-1 text-sm text-emerald-950">{review.sellerReply}</p></div>}
            {review.moderationStatus === 'APPROVED' && <div className="mt-4 space-y-2"><textarea className={field} rows={2} maxLength={1000} placeholder="Write a public response to this customer…" value={drafts[review._id] ?? review.sellerReply ?? ''} onChange={e => setDrafts(v => ({ ...v, [review._id]: e.target.value }))} /><button disabled={busy === review._id} onClick={() => reply(review._id)} className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"><Send size={14} />Save reply</button></div>}
            <div className="mt-3 flex justify-end"><button disabled={busy === review._id} onClick={() => report(review._id)} className="inline-flex items-center gap-1.5 text-xs text-rose-600"><Flag size={13} />Report to platform</button></div></article>)}</div>}{pagination.pages > 1 && <div className="flex items-center justify-between rounded-xl border bg-white p-3"><span className="text-xs text-gray-500">{pagination.total} reviews · Page {page} of {pagination.pages}</span><div className="flex gap-2"><button disabled={page === 1} onClick={() => setPage(v => Math.max(1, v - 1))} className="rounded-lg border px-3 py-2 text-sm disabled:opacity-40">Previous</button><button disabled={page >= pagination.pages} onClick={() => setPage(v => Math.min(pagination.pages, v + 1))} className="rounded-lg border px-3 py-2 text-sm disabled:opacity-40">Next</button></div></div>}</div>;
}
