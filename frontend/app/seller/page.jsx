'use client';
import {useEffect,useState} from 'react';
import Link from 'next/link';
import {Package,ShoppingBag,Boxes,IndianRupee,ArrowUpRight,AlertTriangle} from 'lucide-react';
import {getSellerDashboard} from '@/services/api';
import {toast} from 'sonner';
const money=n=>new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:0}).format(n||0);
export default function SellerDashboard(){
 const [stats,setStats]=useState(null),[loading,setLoading]=useState(true);
 useEffect(()=>{getSellerDashboard().then(r=>{if(r?.success)setStats(r.data);else throw Error(r?.message||'Unable to load dashboard');}).catch(e=>toast.error(e?.response?.data?.message||e.message)).finally(()=>setLoading(false));},[]);
 const cards=[['My products',stats?.products??0,Package],['Orders',stats?.orders??0,ShoppingBag],['Pending fulfilment',stats?.pendingOrders??0,Boxes],['Sales value',money(stats?.revenue),IndianRupee]];
 return <div className="space-y-7"><div><p className="text-xs font-bold uppercase tracking-[.18em] text-emerald-700">Seller overview</p><h1 className="mt-1 text-3xl font-bold text-gray-900">Welcome to your store</h1><p className="mt-2 text-sm text-gray-500">Track product performance and keep customer orders moving.</p></div>
 <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{cards.map(([label,value,Icon])=><div key={label} className="rounded-2xl border border-gray-200 bg-white p-5"><div className="flex items-center justify-between"><p className="text-sm text-gray-500">{label}</p><span className="rounded-xl bg-emerald-50 p-3 text-emerald-700"><Icon size={20}/></span></div><p className="mt-3 text-2xl font-bold text-gray-900">{loading?'—':value}</p></div>)}</div>
 <div className="grid gap-5 lg:grid-cols-2"><Link href="/seller/products" className="group rounded-2xl border border-gray-200 bg-white p-6 transition hover:-translate-y-0.5 hover:shadow-md"><div className="flex items-center justify-between"><Package className="text-emerald-700"/><ArrowUpRight className="text-gray-400 group-hover:text-emerald-700"/></div><h2 className="mt-5 text-lg font-bold">Manage products</h2><p className="mt-1 text-sm text-gray-500">Create listings, upload photos, manage variants, prices and stock.</p></Link>
 <Link href="/seller/orders" className="group rounded-2xl border border-gray-200 bg-white p-6 transition hover:-translate-y-0.5 hover:shadow-md"><div className="flex items-center justify-between"><ShoppingBag className="text-emerald-700"/><ArrowUpRight className="text-gray-400 group-hover:text-emerald-700"/></div><h2 className="mt-5 text-lg font-bold">Manage orders</h2><p className="mt-1 text-sm text-gray-500">Review purchased items and update fulfilment milestones.</p></Link></div>
 <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5"><div className="flex gap-3"><AlertTriangle className="mt-0.5 shrink-0 text-amber-700"/><div><h3 className="font-semibold text-amber-900">Seller order permissions</h3><p className="mt-1 text-sm leading-6 text-amber-800">When an order contains products from multiple sellers, its order-level status must be updated by the store administrator to avoid incorrectly marking another seller’s items as fulfilled.</p></div></div></div>
 </div>;
}
