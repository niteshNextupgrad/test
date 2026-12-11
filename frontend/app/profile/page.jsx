"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, CalendarDays, Heart, MapPin, Package, PackageCheck, RefreshCw, ShieldCheck, ShoppingBag, UserRound } from "lucide-react";
import { toast } from "sonner";
import PageHeader from "@/components/ui/PageHeader";
import AccountSidebar from "@/components/ui/AccountSidebar";
import useAuth from "@/hooks/useAuth";
import { getprofileData, getMyOrders } from "@/services/api";

const formatDate = (value) => value ? new Date(value).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) : "—";
const money = (value) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(Number(value) || 0);

export default function ProfilePage() {
  const { user } = useAuth();
  const [profileData, setProfileData] = useState(null);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadDashboard = useCallback(async (quiet = false) => {
    if (quiet) setRefreshing(true); else setLoading(true);
    try {
      const [profileResponse, orderResponse] = await Promise.all([getprofileData(), getMyOrders()]);
      if (profileResponse?.success) setProfileData(profileResponse.data);
      if (orderResponse?.success) setOrders(Array.isArray(orderResponse.data) ? orderResponse.data : []);
    } catch (error) {
      toast.error(error?.response?.data?.message || error.message || "Unable to load your account dashboard");
    } finally { setLoading(false); setRefreshing(false); }
  }, []);

  useEffect(() => { loadDashboard(); }, [loadDashboard]);

  const profileUser = profileData?.user || user;
  const stats = profileData?.stats || {};
  const activeOrders = orders.filter((order) => !["DELIVERED", "CANCELLED"].includes(order.orderStatus)).length;
  const latestOrders = orders.slice(0, 3);
  const memberSince = formatDate(profileUser?.createdAt);
  const initial = profileUser?.name?.trim()?.charAt(0)?.toUpperCase() || "U";

  const tiles = [
    { label: "Total orders", value: stats.totalOrders ?? orders.length, detail: "Your purchase history", icon: Package, href: "/profile/orders", tone: "bg-emerald-50 text-emerald-700" },
    { label: "Wishlist", value: stats.wishlistItems ?? 0, detail: "Items saved for later", icon: Heart, href: "/profile/wishlist", tone: "bg-rose-50 text-rose-600" },
    { label: "Saved addresses", value: stats.savedAddresses ?? 0, detail: "Faster checkout next time", icon: MapPin, href: "/profile/addresses", tone: "bg-sky-50 text-sky-700" },
    { label: "In progress", value: activeOrders, detail: "Orders on their way", icon: PackageCheck, href: "/profile/orders", tone: "bg-amber-50 text-amber-700" },
  ];

  return <>
    <PageHeader title="My account" crumbs={[{ label: "Account" }]} />
    <div className="container-x py-8 sm:py-10">
      <div className="flex flex-col gap-6 md:flex-row md:items-start md:gap-8">
        <AccountSidebar active="/profile" />
        <div className="min-w-0 flex-1 space-y-6">
          <section className="relative isolate overflow-hidden rounded-[28px] bg-[#173f31] p-6 text-white shadow-sm sm:p-8">
            <div className="pointer-events-none absolute -right-16 -top-24 -z-10 h-72 w-72 rounded-full border-[42px] border-white/5" />
            <div className="pointer-events-none absolute -bottom-32 right-1/4 -z-10 h-64 w-64 rounded-full bg-emerald-300/10 blur-3xl" />
            <div className="flex flex-wrap items-start justify-between gap-5">
              <div className="flex min-w-0 items-center gap-4">
                <div className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-white/15 text-xl font-bold ring-1 ring-white/20">{initial}</div>
                <div className="min-w-0"><p className="text-xs font-semibold uppercase tracking-[0.18em] text-emerald-200">Customer account</p><h1 className="mt-1 truncate text-2xl font-semibold sm:text-3xl">Welcome back, {profileUser?.name?.split(" ")?.[0] || "there"}</h1><p className="mt-1 truncate text-sm text-white/70">{profileUser?.email || "Manage your orders and account details"}</p></div>
              </div>
              <button type="button" onClick={() => loadDashboard(true)} disabled={refreshing} className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-3.5 py-2.5 text-xs font-semibold text-white transition hover:bg-white/15 disabled:opacity-60"><RefreshCw size={14} className={refreshing ? "animate-spin" : ""} />Refresh</button>
            </div>
            <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-white/15 pt-5 text-xs text-white/75"><span className="inline-flex items-center gap-2"><CalendarDays size={14} /> Member since {memberSince}</span><span className="inline-flex items-center gap-2"><ShieldCheck size={14} /> Your account is protected</span></div>
            <div className="mt-6 flex flex-wrap gap-3"><Link href="/shop" className="inline-flex items-center gap-2 rounded-xl bg-[#f3f4ef]  px-4 py-3 text-sm font-bold text-[#173f31] transition hover:bg-emerald-50">Continue shopping <ArrowRight size={16} /></Link><Link href="/profile/orders" className="inline-flex items-center gap-2 rounded-xl border border-white/25 px-4 py-3 text-sm font-semibold text-white transition hover:bg-white/10">Track my orders <ArrowUpRight size={16} /></Link></div>
          </section>

          <section className="grid grid-cols-2 gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {tiles.map(({ label, value, detail, icon: Icon, href, tone }) => <Link href={href} key={label} className="group rounded-2xl border border-line bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md sm:p-5"><div className="flex items-center justify-between gap-2"><span className={`grid h-10 w-10 place-items-center rounded-xl ${tone}`}><Icon size={19} /></span><ArrowUpRight size={16} className="text-ink-mute transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-brand-600" /></div><p className="mt-4 text-2xl font-bold tabular-nums">{loading ? "—" : Number(value || 0).toLocaleString("en-IN")}</p><p className="mt-0.5 text-sm font-semibold">{label}</p><p className="mt-1 text-xs text-ink-mute">{detail}</p></Link>)}
          </section>

          <section className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(250px,0.72fr)]">
            <div className="overflow-hidden rounded-2xl border border-line bg-white shadow-sm">
              <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4 sm:px-6"><div><p className="text-xs font-semibold uppercase tracking-wider text-brand-600">Your activity</p><h2 className="mt-1 text-lg font-semibold">Recent orders</h2></div><Link href="/profile/orders" className="text-xs font-semibold text-brand-700 hover:underline">View all</Link></div>
              {loading ? <div className="p-8 text-center text-sm text-ink-mute">Loading your orders…</div> : latestOrders.length ? <div className="divide-y divide-line">{latestOrders.map((order) => <Link href={`/profile/orders/${order._id}`} key={order._id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 transition hover:bg-sand/40 sm:px-6"><div className="min-w-0"><p className="text-sm font-semibold">Order #{String(order._id).slice(-8).toUpperCase()}</p><p className="mt-1 text-xs text-ink-mute">{formatDate(order.createdAt)} · {(order.orderItems || []).reduce((sum, item) => sum + Number(item.quantity || 0), 0)} item(s)</p></div><div className="flex items-center gap-3"><div className="text-right"><p className="text-sm font-bold">{money(order.totalPrice)}</p><p className="mt-1 text-[10px] font-semibold uppercase tracking-wide text-brand-700">{String(order.orderStatus || "PENDING").replaceAll("_", " ")}</p></div><ArrowRight size={15} className="text-ink-mute" /></div></Link>)}</div> : <div className="px-6 py-10 text-center"><ShoppingBag className="mx-auto text-ink-mute" size={30} /><p className="mt-3 text-sm font-semibold">No orders yet</p><p className="mt-1 text-xs text-ink-mute">Your recent purchases will appear here.</p><Link href="/shop" className="btn-primary mt-5 inline-flex">Explore the shop</Link></div>}
            </div>
            <div className="space-y-4">
              <div className="rounded-2xl border border-line bg-white p-5 shadow-sm"><div className="flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl bg-sand text-brand-700"><UserRound size={19} /></span><div><h2 className="font-semibold">Personal details</h2><p className="text-xs text-ink-mute">Your account information</p></div></div><dl className="mt-5 space-y-4">{[["Full name", profileUser?.name], ["Email", profileUser?.email], ["Mobile", profileUser?.mobile || profileUser?.phone]].map(([label, value]) => <div key={label}><dt className="text-[11px] font-semibold uppercase tracking-wider text-ink-mute">{label}</dt><dd className="mt-1 break-words text-sm font-medium">{value || "Not added"}</dd></div>)}</dl><Link href="/profile" className="mt-5 inline-flex items-center gap-1 text-xs font-semibold text-brand-700 hover:underline">Account overview <ArrowRight size={13} /></Link></div>
              <div className="rounded-2xl bg-[#f3f5ef] p-5"><p className="text-sm font-semibold text-[#263b2f]">Need a hand?</p><p className="mt-1 text-xs leading-5 text-[#617166]">Reach our support team for help with orders, returns or your account.</p><Link href="/contact" className="mt-4 inline-flex items-center gap-2 text-xs font-bold text-[#24543f] hover:underline">Contact support <ArrowUpRight size={14} /></Link></div>
            </div>
          </section>
        </div>
      </div>
    </div>
  </>;
}
