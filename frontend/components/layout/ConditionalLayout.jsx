'use client';
import {Suspense,useEffect,useState} from 'react';
import {usePathname} from 'next/navigation';
import Link from 'next/link';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import {getPublicStoreSettings} from '@/services/api';
export default function ConditionalLayout({children}){
 const pathname=usePathname();
 const isAdminRoute=pathname==='/admin'||pathname.startsWith('/admin/');
 const isSellerRoute=pathname==='/seller'||pathname.startsWith('/seller/');
 const isWorkspaceRoute=isAdminRoute||isSellerRoute;
 const isExemptRoute=pathname.startsWith('/login')||pathname.startsWith('/register')||pathname.startsWith('/forgot-password')||pathname.startsWith('/auth/')||pathname.startsWith('/contact')||pathname.startsWith('/newsletter/unsubscribe');
 const [maintenance,setMaintenance]=useState(false),[storeName,setStoreName]=useState('MyStore');
 useEffect(()=>{let active=true;if(isWorkspaceRoute||isExemptRoute){setMaintenance(false);return()=>{active=false;};}getPublicStoreSettings().then(r=>{if(active&&r?.success){setMaintenance(Boolean(r.data?.maintenanceMode));setStoreName(r.data?.storeName||'MyStore');}}).catch(()=>{});return()=>{active=false;};},[pathname,isWorkspaceRoute,isExemptRoute]);
 if(isWorkspaceRoute)return <div id="main-content">{children}</div>;
 if(maintenance)return <main id="main-content" className="container-x flex min-h-screen items-center justify-center py-20 text-center"><div className="max-w-xl"><p className="eyebrow">We will be right back</p><h1 className="mt-3 text-4xl font-semibold">{storeName} is under maintenance</h1><p className="mt-4 text-ink-soft">We are making improvements. Please check back shortly.</p><Link href="/contact" className="btn-outline mt-6 inline-flex">Contact support</Link></div></main>;
 return <div className="flex min-h-screen flex-col"><Suspense fallback={null}><Header/></Suspense><main id="main-content" className="flex-grow">{children}</main><Footer/></div>;
}
