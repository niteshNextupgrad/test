'use client';
import {useEffect,useState} from 'react';
import Link from 'next/link';
import {usePathname,useRouter} from 'next/navigation';
import {LayoutDashboard,Package,ShoppingBag,Star,LogOut,Store,MessageCircle} from 'lucide-react';
import useAuth from '@/hooks/useAuth';
import {userLogout,getprofileData} from '@/services/api';
import {toast} from 'sonner';
import {ADMIN_ROLES, normalizeRole} from '@/lib/admin-config';

export default function SellerShell({children}){
 const {user,isHydrated,logout,setUser}=useAuth(); const router=useRouter(); const path=usePathname(); const [verified,setVerified]=useState(false); const [logoutConfirmOpen,setLogoutConfirmOpen]=useState(false);
 useEffect(()=>{
  if(!isHydrated)return;
  let active=true;
  if(!user){router.replace('/login');return;}
  getprofileData().then(res=>{
   const latest=res?.data?.user||res?.data;
   if(!latest)throw new Error('Unable to verify seller session');
   if(!(normalizeRole(latest.role)==='seller'||ADMIN_ROLES.includes(normalizeRole(latest.role)))){router.replace('/access-denied');return;}
   if(active){setUser(latest);setVerified(true);}
  }).catch(()=>{if(active)router.replace('/login');});
  return()=>{active=false;};
 },[isHydrated,user?._id,router,setUser]);
 const leave=async()=>{try{await userLogout();}catch{}logout();router.replace('/login');};
 if(!isHydrated||!verified||!user||(!(normalizeRole(user.role)==='seller'||ADMIN_ROLES.includes(normalizeRole(user.role)))))return <div className="grid min-h-screen place-items-center text-sm text-gray-500">Checking seller access…</div>;
 const nav=[['Overview','/seller',LayoutDashboard],['Products','/seller/products',Package],['Orders','/seller/orders',ShoppingBag],['Reviews','/seller/reviews',Star],['Questions','/seller/questions',MessageCircle]];
 return <div className="min-h-screen bg-[#f5f7f6] lg:flex">
  <aside className="bg-[#17231f] text-white lg:sticky lg:top-0 lg:h-screen lg:w-64 lg:shrink-0">
   <div className="flex h-16 items-center gap-3 border-b border-white/10 px-5"><span className="grid h-9 w-9 place-items-center rounded-xl bg-emerald-500"><Store size={19}/></span><div><p className="font-bold">MyStore</p><p className="text-[10px] uppercase tracking-widest text-emerald-300">Seller centre</p></div></div>
   <nav className="flex gap-2 overflow-x-auto p-3 lg:block lg:space-y-1">{nav.map(([label,href,Icon])=><Link key={href} href={href} className={`flex shrink-0 items-center gap-3 rounded-xl px-3 py-3 text-sm ${path===href?'bg-emerald-500 text-white':'text-gray-300 hover:bg-white/10'}`}><Icon size={18}/>{label}</Link>)}</nav>
   <div className="hidden border-t border-white/10 p-4 lg:block"><p className="truncate text-sm font-semibold">{user.name}</p><p className="text-xs capitalize text-gray-400">Seller account</p><button onClick={()=>setLogoutConfirmOpen(true)} className="mt-4 flex items-center gap-2 text-sm text-gray-300 hover:text-white"><LogOut size={16}/> Sign out</button></div>
  </aside>
  <div className="min-w-0 flex-1"><header className="flex h-16 items-center justify-between border-b border-gray-200 bg-white px-5"><div><p className="text-sm font-semibold text-gray-800">Seller workspace</p><p className="text-xs text-gray-500">Manage your catalogue and fulfilment</p></div><button onClick={()=>setLogoutConfirmOpen(true)} className="flex items-center gap-2 text-sm text-gray-600 lg:hidden"><LogOut size={16}/> Logout</button></header><main className="mx-auto max-w-[1500px] p-4 sm:p-6 lg:p-8">{children}</main></div>
  {logoutConfirmOpen && <div className="fixed inset-0 z-[100] grid place-items-center bg-black/50 p-4" role="dialog" aria-modal="true" aria-labelledby="seller-logout-title"><div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl"><div className="mb-4 grid h-11 w-11 place-items-center rounded-full bg-rose-50 text-rose-600"><LogOut size={20}/></div><h2 id="seller-logout-title" className="text-lg font-bold text-gray-900">Sign out of seller workspace?</h2><p className="mt-2 text-sm text-gray-500">You will need to sign in again to manage your seller account.</p><div className="mt-6 flex justify-end gap-2"><button onClick={()=>setLogoutConfirmOpen(false)} className="rounded-lg border px-4 py-2 text-sm">Cancel</button><button onClick={leave} className="rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white">Sign out</button></div></div></div>}
 </div>;
}
