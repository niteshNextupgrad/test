'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Bell, GitCompareArrows, MessageCircle, Send } from 'lucide-react';
import { toast } from 'sonner';
import { askProductQuestion, createProductPriceAlert, getProductQuestions } from '@/services/api';

const money = (value) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(Number(value) || 0);
const RECENT_KEY = 'mystore:recently-viewed:v1';
const COMPARE_KEY = 'mystore:compare:v1';

export function RecentViewTracker({ product }) {
  useEffect(() => {
    if (!product?._id) return;
    try {
      const current = JSON.parse(localStorage.getItem(RECENT_KEY) || '[]');
      const next = [
        { _id: product._id, name: product.name, brand: product.brand, price: product.discountedPrice || product.price, image: product.images?.[0] || '', category: product.category?.name || '' },
        ...current.filter((item) => String(item._id) !== String(product._id)),
      ].slice(0, 12);
      localStorage.setItem(RECENT_KEY, JSON.stringify(next));
    } catch { /* Private browsing/storage restrictions should not block product viewing. */ }
  }, [product]);
  return null;
}

export function CompareButton({ product }) {
  const [selected, setSelected] = useState(false);
  useEffect(() => {
    try { setSelected(JSON.parse(localStorage.getItem(COMPARE_KEY) || '[]').some((item) => String(item._id) === String(product?._id || product?.id))); } catch { /* ignore */ }
  }, [product]);
  const toggle = () => {
    const id = product?._id || product?.id;
    if (!id) return;
    try {
      const current = JSON.parse(localStorage.getItem(COMPARE_KEY) || '[]');
      const exists = current.some((item) => String(item._id) === String(id));
      if (exists) {
        const next = current.filter((item) => String(item._id) !== String(id));
        localStorage.setItem(COMPARE_KEY, JSON.stringify(next));
        setSelected(false);
        toast.success('Removed from comparison');
      } else {
        if (current.length >= 4) return toast.error('Compare up to 4 products at a time');
        const next = [...current, { _id: id, name: product.name, brand: product.brand || '', price: Number(product.price) || 0, oldPrice: Number(product.oldPrice || product.discountedPrice || 0), image: product.image || product.images?.[0] || '', rating: Number(product.rating || product.ratingsAverage || 0), stock: Number(product.stock || 0), category: product.category?.name || product.category || '', attributes: product.attributes || {}, specifications: product.specifications || [], url: `/product/${id}` }];
        localStorage.setItem(COMPARE_KEY, JSON.stringify(next));
        setSelected(true);
        toast.success('Added to comparison');
      }
      window.dispatchEvent(new Event('mystore:compare'));
    } catch { toast.error('Could not update comparison list'); }
  };
  return <button type="button" onClick={toggle} aria-pressed={selected} className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition ${selected ? 'border-brand-700 bg-brand-50 text-brand-800' : 'border-line text-ink-soft hover:border-brand-500 hover:text-brand-700'}`}><GitCompareArrows size={14}/>{selected ? 'Added to compare' : 'Compare'}</button>;
}

export function PriceAlertForm({ productId, currentPrice }) {
  const [target, setTarget] = useState('');
  const [busy, setBusy] = useState(false);
  const save = async (event) => {
    event.preventDefault();
    setBusy(true);
    try {
      const result = await createProductPriceAlert(productId, Number(target));
      if (!result?.success) throw new Error(result?.message || 'Could not save price alert');
      toast.success('Price alert saved. We will notify you in My Notifications when the price reaches your target.');
      setTarget('');
    } catch (error) { toast.error(error.response?.data?.message || error.message || 'Please sign in to set a price alert'); }
    finally { setBusy(false); }
  };
  return <form onSubmit={save} className="mt-4 rounded-2xl border border-line bg-white p-4">
    <div className="flex items-center gap-2 text-sm font-semibold"><Bell size={16}/> Get a price-drop alert</div>
    <p className="mt-1 text-xs text-ink-mute">Current price: {money(currentPrice)}. Set a lower target price.</p>
    <div className="mt-3 flex gap-2"><label className="sr-only" htmlFor="price-alert-target">Target price</label><input id="price-alert-target" type="number" min="1" max={Math.max(1, Number(currentPrice) - 1)} step="1" required value={target} onChange={(e) => setTarget(e.target.value)} placeholder="Your target price (₹)" className="field min-w-0 flex-1"/><button disabled={busy || !target} className="btn-primary !px-4" type="submit">{busy ? 'Saving…' : 'Set alert'}</button></div>
  </form>;
}

export function ProductQuestions({ productId }) {
  const [items, setItems] = useState([]);
  const [question, setQuestion] = useState('');
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ pages: 1, total: 0 });
  const load = useCallback(async () => {
    setLoading(true);
    try { const result = await getProductQuestions(productId, { page, limit: 10 }); setItems(result?.success ? result.data || [] : []); setPagination(result?.pagination || { pages: 1, total: 0 }); }
    catch { setItems([]); }
    finally { setLoading(false); }
  }, [productId, page]);
  useEffect(() => { load(); }, [load]);
  const submit = async (event) => {
    event.preventDefault(); setBusy(true);
    try {
      const result = await askProductQuestion(productId, question);
      if (!result?.success) throw new Error(result?.message || 'Could not submit question');
      toast.success('Question submitted. It will appear after moderation.'); setQuestion('');
    } catch (error) { toast.error(error.response?.data?.message || error.message || 'Please sign in to ask a question'); }
    finally { setBusy(false); }
  };
  return <section className="mt-20" id="questions">
    <div className="mb-6"><p className="eyebrow">Product help</p><h2 className="mt-2 text-2xl font-semibold">Questions & answers</h2><p className="mt-1 text-sm text-ink-mute">Ask about fit, specifications, usage or product details.</p></div>
    <form onSubmit={submit} className="card mb-6 p-4 sm:p-5"><label htmlFor="product-question" className="mb-2 block text-sm font-semibold">Ask a question</label><textarea id="product-question" value={question} onChange={(e) => setQuestion(e.target.value)} minLength={8} maxLength={1000} required rows={3} placeholder="What would you like to know about this product?" className="field w-full"/><div className="mt-3 flex items-center justify-between gap-3"><span className="text-xs text-ink-mute">{question.length}/1000 characters. Questions are moderated before publication.</span><button type="submit" disabled={busy || question.trim().length < 8} className="btn-primary"><Send size={15}/>{busy ? 'Submitting…' : 'Submit question'}</button></div></form>
    {loading ? <p className="text-sm text-ink-mute">Loading questions…</p> : items.length ? <><div className="space-y-3">{items.map((item) => <article key={item._id} className="card p-4 sm:p-5"><div className="flex gap-3"><MessageCircle className="mt-0.5 shrink-0 text-brand-700" size={18}/><div className="min-w-0"><p className="text-sm font-semibold">{item.question}</p><p className="mt-1 text-xs text-ink-mute">Asked by {item.user?.name || 'Customer'}</p>{item.answer ? <div className="mt-3 rounded-xl bg-sand/70 p-3"><p className="text-xs font-semibold text-brand-800">Seller answer</p><p className="mt-1 whitespace-pre-line text-sm">{item.answer}</p></div> : <p className="mt-2 text-xs text-ink-mute">Awaiting seller response</p>}</div></div></article>)}</div>{pagination.pages>1&&<div className="mt-4 flex items-center justify-between"><button disabled={page<=1} onClick={()=>setPage(p=>p-1)} className="btn-outline !py-2 disabled:opacity-40">Previous</button><span className="text-xs text-ink-mute">Page {page} of {pagination.pages}</span><button disabled={page>=pagination.pages} onClick={()=>setPage(p=>p+1)} className="btn-outline !py-2 disabled:opacity-40">Next</button></div>}</> : <div className="card p-6 text-center text-sm text-ink-mute">No questions yet. Be the first to ask.</div>}
  </section>;
}

export function RecentProductsSection() {
  const [items, setItems] = useState([]);
  useEffect(() => { try { setItems(JSON.parse(localStorage.getItem(RECENT_KEY) || '[]')); } catch { setItems([]); } }, []);
  if (!items.length) return null;
  return <section className="container-x py-8"><div className="mb-4 flex items-center justify-between"><h2 className="text-xl font-semibold">Recently viewed</h2><button className="text-xs font-semibold text-brand-700" onClick={() => { localStorage.removeItem(RECENT_KEY); setItems([]); }}>Clear history</button></div><div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">{items.slice(0, 6).map((item) => <Link key={item._id} href={`/product/${item._id}`} className="group overflow-hidden rounded-xl border border-line bg-white"><div className="aspect-[4/5] bg-sand"><img src={item.image || '/placeholder.png'} alt={item.name} className="h-full w-full object-cover" loading="lazy"/></div><div className="p-3"><p className="line-clamp-2 text-sm font-semibold group-hover:text-brand-700">{item.name}</p><p className="mt-1 text-sm">{money(item.price)}</p></div></Link>)}</div></section>;
}
