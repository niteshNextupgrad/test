'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { GitCompareArrows, X } from 'lucide-react';
import PageHeader from '@/components/ui/PageHeader';

const KEY = 'mystore:compare:v1';
const money = (value) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(Number(value) || 0);
export default function ComparePage() {
  const [items, setItems] = useState([]);
  const [ready, setReady] = useState(false);
  const load = () => { try { setItems(JSON.parse(localStorage.getItem(KEY) || '[]')); } catch { setItems([]); } setReady(true); };
  useEffect(() => { load(); window.addEventListener('mystore:compare', load); window.addEventListener('storage', load); return () => { window.removeEventListener('mystore:compare', load); window.removeEventListener('storage', load); }; }, []);
  const remove = (id) => { const next = items.filter((item) => String(item._id) !== String(id)); localStorage.setItem(KEY, JSON.stringify(next)); setItems(next); window.dispatchEvent(new Event('mystore:compare')); };
  const rows = [ ['Brand', (p) => p.brand || '—'], ['Price', (p) => money(p.price)], ['Previous price', (p) => p.oldPrice ? money(p.oldPrice) : '—'], ['Rating', (p) => p.rating ? `${Number(p.rating).toFixed(1)} / 5` : 'Not rated'], ['Availability', (p) => Number(p.stock) > 0 ? 'In stock' : 'Out of stock'], ['Category', (p) => p.category || '—'], ['Specifications', (p) => Object.entries(p.attributes || {}).map(([k,v]) => `${k}: ${v}`).concat((p.specifications || []).map((s) => `${s.key}: ${s.value}`)).join(' · ') || '—'] ];
  return <><PageHeader title="Compare products" subtitle="Compare prices, ratings, availability and specifications side by side." crumbs={[{ label: 'Shop', href: '/shop' }, { label: 'Compare' }]} /><main className="container-x min-h-[50vh] py-10">{!ready ? <p>Loading comparison…</p> : !items.length ? <div className="card p-12 text-center"><GitCompareArrows className="mx-auto h-10 w-10 text-ink-mute"/><h2 className="mt-4 text-xl font-semibold">No products to compare</h2><p className="mt-2 text-sm text-ink-mute">Use Compare on product cards to add up to four products.</p><Link href="/shop" className="btn-primary mt-5 inline-flex">Browse products</Link></div> : <div className="overflow-x-auto rounded-2xl border border-line bg-white"><table className="w-full min-w-[680px] border-collapse text-left text-sm"><thead><tr><th className="w-40 border-b border-line p-4">Product</th>{items.map((item) => <th key={item._id} className="border-b border-l border-line p-4 align-top"><div className="flex items-start justify-between gap-2"><Link href={item.url || `/product/${item._id}`} className="font-semibold hover:text-brand-700">{item.name}</Link><button onClick={() => remove(item._id)} aria-label={`Remove ${item.name}`}><X size={16}/></button></div><img src={item.image || '/placeholder.png'} alt={item.name} className="mt-3 h-36 w-28 rounded-lg bg-sand object-cover"/><Link href={item.url || `/product/${item._id}`} className="btn-outline mt-3 inline-flex !py-2">View product</Link></th>)}</tr></thead><tbody>{rows.map(([label, value]) => <tr key={label}><th className="border-b border-line bg-sand/50 p-4 font-semibold">{label}</th>{items.map((item) => <td key={item._id} className="border-b border-l border-line p-4">{value(item)}</td>)}</tr>)}</tbody></table></div>}</main></>;
}
