'use client';

import { useCallback, useEffect, useState } from 'react';
import { MessageCircle, Send, ChevronLeft, ChevronRight } from 'lucide-react';
import { toast } from 'sonner';
import { answerSellerProductQuestion, getSellerProductQuestions } from '@/services/api';


export default function SellerQuestionsPage() {
  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [answers, setAnswers] = useState({});
  const [busy, setBusy] = useState('');
  const [loading, setLoading] = useState(true);
  
  const load = useCallback(async () => {
    setLoading(true);
    try {
      const r = await getSellerProductQuestions({ page, limit: 15, status });
      if (!r?.success) throw new Error(r?.message || 'Could not load questions');
      setItems(r.data || []); setPagination(r.pagination || { page: 1, pages: 1, total: 0 });
    }
    catch (e) {
      toast.error(e.response?.data?.message || e.message);
    } finally {
      setLoading(false);
    }
  }, [page, status]);
  useEffect(() => { load(); }, [load]);

  const submit = async (id) => { setBusy(id); try { const r = await answerSellerProductQuestion(id, answers[id] || ''); if (!r?.success) throw new Error(r?.message || 'Could not save answer'); toast.success(r.message || 'Answer saved'); setAnswers(x => ({ ...x, [id]: '' })); load(); } catch (e) { toast.error(e.response?.data?.message || e.message); } finally { setBusy(''); } };

  return (
    <div>
      <div className="mb-6"><p className="text-xs font-bold uppercase tracking-widest text-emerald-700">Customer engagement</p><h1 className="mt-2 text-2xl font-bold text-gray-900">Product questions</h1><p className="mt-1 text-sm text-gray-500">Answer customer questions about your products. Answers appear publicly after the question is approved by the store team.</p></div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-white p-4"><p className="text-sm text-gray-600">{pagination.total || 0} questions</p><select className="rounded-lg border px-3 py-2 text-sm" value={status} onChange={e => { setStatus(e.target.value); setPage(1); }}><option value="">All statuses</option><option value="PENDING">Pending</option><option value="APPROVED">Approved</option><option value="REJECTED">Rejected</option></select></div>
      {loading ? <div className="rounded-xl border bg-white p-10 text-center text-sm text-gray-500">Loading questions…</div> : !items.length ? <div className="rounded-xl border bg-white p-10 text-center"><MessageCircle className="mx-auto text-gray-400" /><p className="mt-3 font-semibold">No questions found</p></div> : <div className="space-y-3">{items.map(q => <article key={q._id} className="rounded-xl border bg-white p-5"><div className="flex flex-wrap justify-between gap-2"><div><p className="text-xs font-semibold text-emerald-700">{q.product?.name || 'Product'}</p><p className="mt-2 font-semibold text-gray-900">{q.question}</p><p className="mt-1 text-xs text-gray-500">Asked by {q.user?.name || 'Customer'} · {new Date(q.createdAt).toLocaleDateString('en-IN')}</p></div><span className="h-fit rounded-full bg-gray-100 px-3 py-1 text-xs font-semibold">{q.status}</span></div><label className="mt-4 block text-xs font-semibold text-gray-600">Your answer</label><textarea rows={3} maxLength={2000} value={answers[q._id] ?? q.answer ?? ''} onChange={e => setAnswers(x => ({ ...x, [q._id]: e.target.value }))} className="mt-2 w-full rounded-lg border p-3 text-sm" placeholder="Write a helpful answer…" /><div className="mt-3 flex justify-end"><button disabled={busy === q._id || String(answers[q._id] ?? q.answer ?? '').trim().length < 2} onClick={() => submit(q._id)} className="inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"><Send size={14} />{busy === q._id ? 'Saving…' : 'Save answer'}</button></div></article>)}</div>}
      <div className="mt-5 flex items-center justify-between"><button disabled={page <= 1} onClick={() => setPage(x => x - 1)} className="inline-flex items-center gap-1 rounded-lg border bg-white px-3 py-2 text-sm disabled:opacity-40"><ChevronLeft size={16} />Previous</button><span className="text-xs text-gray-500">Page {pagination.page || page} of {pagination.pages || 1}</span><button disabled={page >= (pagination.pages || 1)} onClick={() => setPage(x => x + 1)} className="inline-flex items-center gap-1 rounded-lg border bg-white px-3 py-2 text-sm disabled:opacity-40">Next<ChevronRight size={16} /></button></div>
    </div>
  )
}
