
'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

import {
    LayoutDashboard,
    Package,
    Layers,
    Tags,
    Boxes,
    ShoppingBag,
    RotateCcw,
    Wallet,
    CreditCard,
    Users,
    MessageSquare,
    Ticket,
    Megaphone,
    Image,
    ChartNoAxesCombined,
    UserCog,
    ShieldCheck,
    Settings,
    History,
    Mail,
    X,
    Store,
    ChevronLeft,
} from 'lucide-react';

import { useEffect, useState } from 'react';
import { getMyAdminPermissions } from '@/services/api';
import {
    ADMIN_NAVIGATION,
    hasPermission,
} from '@/lib/admin-config';

const ICONS = {
    LayoutDashboard,
    Package,
    Layers,
    Tags,
    Boxes,
    ShoppingBag,
    RotateCcw,
    Wallet,
    CreditCard,
    Users,
    MessageSquare,
    Ticket,
    Megaphone,
    Image,
    ChartNoAxesCombined,
    UserCog,
    ShieldCheck,
    Settings,
    History,
    Mail,
};

export default function AdminSidebar({
    user,
    mobileOpen,
    setMobileOpen,
    collapsed,
    setCollapsed,
}) {
    const pathname = usePathname();
    const role = user?.role || '';
    const [serverPermissions, setServerPermissions] = useState([]);
    const [permissionsLoaded, setPermissionsLoaded] = useState(false);
    useEffect(() => { getMyAdminPermissions().then((r) => { if (r?.success) setServerPermissions(r.data || []); }).catch(() => {}).finally(() => setPermissionsLoaded(true)); }, []);
    const canSee = (permission) => {
        if (serverPermissions.includes('*')) return true;
        const key = permission === 'dashboard' ? 'dashboard.view' : permission === 'reports' ? 'reports.view' : `${permission}.manage`;
        if (permissionsLoaded) return serverPermissions.includes(key) || ['roles','admin_users','activity_logs'].includes(permission) && role === 'superadmin';
        return hasPermission(role, permission);
    };

    const isActive = (href) => {
        if (href === '/admin') {
            return pathname === '/admin';
        }

        return pathname === href || pathname.startsWith(`${href}/`);
    };

    return (
        <>
            {/* Mobile overlay */}
            {mobileOpen && (
                <div
                    className="fixed inset-0 z-40 bg-black/40 lg:hidden"
                    onClick={() => setMobileOpen(false)}
                />
            )}

            <aside
                className={`
                    fixed inset-y-0 left-0 z-50
                    flex flex-col
                    border-r border-[#26352f]
                    bg-[#17231f] text-white
                    transition-all duration-300
                    lg:sticky lg:top-0 lg:z-30
                    lg:h-screen
                    ${collapsed ? 'lg:w-[84px]' : 'lg:w-[260px]'}
                    ${mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
                    w-[270px]
                `}
            >
                {/* Brand */}
                <div className="flex h-[76px] items-center justify-between border-b border-white/10 px-5">

                    <Link
                        href="/admin"
                        className="flex items-center gap-3"
                        onClick={() => setMobileOpen(false)}
                    >
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500 text-white">
                            <Store size={21} />
                        </span>

                        <div className={collapsed ? 'lg:hidden' : ''}>
                            <p className="text-[17px] font-bold tracking-tight">
                                MyStore
                            </p>

                            <p className="text-[10px] font-medium uppercase tracking-[2px] text-emerald-400">
                                Administration
                            </p>
                        </div>
                    </Link>

                    <button
                        onClick={() => setMobileOpen(false)}
                        className="rounded-lg p-2 text-gray-400 hover:bg-white/10 lg:hidden"
                    >
                        <X size={19} />
                    </button>

                    <button
                        onClick={() => setCollapsed(!collapsed)}
                        className="hidden rounded-lg p-2 text-gray-400 hover:bg-white/10 lg:block"
                        title="Collapse sidebar"
                    >
                        <ChevronLeft
                            size={18}
                            className={collapsed ? 'rotate-180' : ''}
                        />
                    </button>
                </div>

                {/* Navigation */}
                <nav className="admin-sidebar-scroll min-h-0 flex-1 space-y-7 overflow-y-auto overflow-x-hidden px-3 py-6">

                    {ADMIN_NAVIGATION.map((group) => {
                        const visibleItems = group.items.filter((item) =>
                            canSee(item.permission)
                        );

                        if (!visibleItems.length) return null;

                        return (
                            <div key={group.title}>

                                {!collapsed && (
                                    <p className="mb-3 px-3 text-[10px] font-bold tracking-[1.5px] text-gray-500">
                                        {group.title}
                                    </p>
                                )}

                                <div className="space-y-1">

                                    {visibleItems.map((item) => {
                                        const Icon = ICONS[item.icon];
                                        const active = isActive(item.href);

                                        return (
                                            <Link
                                                key={item.href}
                                                href={item.href}
                                                onClick={() => setMobileOpen(false)}
                                                title={collapsed ? item.label : ''}
                                                className={`
                                                    flex items-center gap-3
                                                    rounded-xl px-3 py-3
                                                    text-[13px] font-medium
                                                    transition-colors
                                                    ${active
                                                        ? 'bg-emerald-500 text-white shadow-lg shadow-emerald-950/20'
                                                        : 'text-gray-400 hover:bg-white/5 hover:text-white'
                                                    }
                                                `}
                                            >
                                                <Icon size={18} className="shrink-0" />

                                                <span className={collapsed ? 'lg:hidden' : ''}>
                                                    {item.label}
                                                </span>
                                            </Link>
                                        );
                                    })}

                                </div>
                            </div>
                        );
                    })}

                </nav>

                {/* Sidebar footer */}
                <div className="border-t border-white/10 p-4">
                    <div className={`rounded-xl bg-white/5 p-3 ${collapsed ? 'lg:hidden' : ''}`}>
                        <p className="text-xs font-semibold text-white">
                            MyStore Admin
                        </p>

                        <p className="mt-1 text-[11px] text-gray-500">
                            Store management panel
                        </p>
                    </div>
                </div>

            </aside>
        </>
    );
}
