
'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

import {
    Menu,
    Search,
    Bell,
    ChevronDown,
    UserCircle,
    LogOut,
    Settings,
} from 'lucide-react';

import useAuth from '@/hooks/useAuth';
import { userLogout } from '@/services/api';

export default function AdminTopbar({
    user,
    setMobileOpen,
}) {
    const router = useRouter();
    const { logout } = useAuth();

    const [profileOpen, setProfileOpen] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [loggingOut, setLoggingOut] = useState(false);
    const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);

    const name = user?.name || 'Administrator';
    const role = (user?.role || 'Admin').replaceAll('_', ' ');

    const handleLogout = async () => {
        if (loggingOut) return;

        try {
            setLoggingOut(true);

            // Ask backend to invalidate the refresh session.
            await userLogout();

        } catch (error) {
            console.error('Logout API error:', error);
        } finally {
            // Always clear local authentication state.
            logout();
            router.replace('/login');
            router.refresh();
            setLoggingOut(false);
        }
    };

    return (
        <header className="sticky top-0 z-30 flex h-[76px] items-center justify-between gap-4 border-b border-gray-200 bg-white px-4 sm:px-6 lg:px-8">

            {/* Left */}
            <div className="flex min-w-0 items-center gap-3">

                <button
                    onClick={() => setMobileOpen(true)}
                    className="rounded-xl border border-gray-200 p-2 text-gray-600 hover:bg-gray-50 lg:hidden"
                >
                    <Menu size={20} />
                </button>

                <div className="hidden min-w-0 sm:block">
                    <p className="text-sm font-semibold text-gray-800">
                        Store Administration
                    </p>

                    <p className="mt-0.5 text-xs text-gray-400">
                        Manage your store and operations
                    </p>
                </div>

            </div>

            {/* Search */}
            <div className="hidden w-full max-w-[380px] md:block">
                <div className="flex items-center gap-3 rounded-xl border border-gray-200 bg-gray-50 px-4 py-2.5 focus-within:border-emerald-500 focus-within:bg-white">

                    <Search size={17} className="text-gray-400" />

                    <input
                        type="search"
                        value={searchQuery}
                        onChange={(event) => setSearchQuery(event.target.value)}
                        onKeyDown={(event) => {
                            if (event.key === 'Enter' && searchQuery.trim()) {
                                router.push(`/admin/products?search=${encodeURIComponent(searchQuery.trim())}`);
                            }
                        }}
                        placeholder="Search products and press Enter..."
                        aria-label="Search products"
                        className="w-full bg-transparent text-sm outline-none placeholder:text-gray-400"
                    />

                    <kbd className="hidden rounded border border-gray-200 bg-white px-1.5 py-0.5 text-[10px] text-gray-400 lg:block">
                        /
                    </kbd>

                </div>
            </div>

            {/* Right */}
            <div className="flex shrink-0 items-center gap-2 sm:gap-4">

                <Link
                    href="/admin/activity-logs"
                    className="relative rounded-xl p-2.5 text-gray-500 transition hover:bg-gray-100 hover:text-gray-800"
                    aria-label="Open activity logs"
                    title="Activity logs"
                >
                    <Bell size={19} />
                </Link>

                <div className="h-8 w-px bg-gray-200" />

                {/* Profile dropdown */}
                <div className="relative">

                    <button
                        onClick={() => setProfileOpen(!profileOpen)}
                        className="flex items-center gap-2 rounded-xl p-1.5 transition hover:bg-gray-50"
                    >

                        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-emerald-100 text-sm font-bold text-emerald-800">
                            {name.charAt(0).toUpperCase()}
                        </div>

                        <div className="hidden text-left sm:block">
                            <p className="max-w-[120px] truncate text-xs font-semibold capitalize text-gray-800">
                                {name}
                            </p>

                            <p className="text-[11px] capitalize text-gray-400">
                                {role}
                            </p>
                        </div>

                        <ChevronDown size={15} className="hidden text-gray-400 sm:block" />

                    </button>

                    {profileOpen && (
                        <>
                            <button
                                className="fixed inset-0 z-40 cursor-default"
                                onClick={() => setProfileOpen(false)}
                                aria-label="Close profile menu"
                            />

                            <div className="absolute right-0 top-14 z-50 w-56 overflow-hidden rounded-2xl border border-gray-100 bg-white p-2 shadow-xl">

                                <div className="border-b border-gray-100 px-3 py-3">
                                    <p className="truncate text-sm font-semibold text-gray-800">
                                        {name}
                                    </p>

                                    <p className="mt-1 text-xs capitalize text-gray-400">
                                        {role}
                                    </p>
                                </div>

                                <button
                                    onClick={() => {
                                        setProfileOpen(false);
                                        router.push('/admin/profile');
                                    }}
                                    className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-gray-600 hover:bg-gray-50"
                                >
                                    <UserCircle size={17} />
                                    My Profile
                                </button>

                                <button
                                    onClick={() => {
                                        setProfileOpen(false);
                                        router.push('/admin/settings');
                                    }}
                                    className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-gray-600 hover:bg-gray-50"
                                >
                                    <Settings size={17} />
                                    Settings
                                </button>

                                <div className="my-1 border-t border-gray-100" />

                                <button
                                    onClick={() => { setProfileOpen(false); setLogoutConfirmOpen(true); }}
                                    disabled={loggingOut}
                                    className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-red-600 hover:bg-red-50 disabled:opacity-50"
                                >
                                    <LogOut size={17} />
                                    {loggingOut ? 'Logging out...' : 'Logout'}
                                </button>

                            </div>
                        </>
                    )}

                </div>

            </div>

            {logoutConfirmOpen && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4" role="dialog" aria-modal="true" aria-labelledby="admin-logout-title">
                    <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl">
                        <div className="mb-4 grid h-11 w-11 place-items-center rounded-full bg-rose-50 text-rose-600"><LogOut size={20}/></div>
                        <h2 id="admin-logout-title" className="text-lg font-bold text-gray-900">Sign out of admin?</h2>
                        <p className="mt-2 text-sm text-gray-500">You will need to sign in again to access the administration area.</p>
                        <div className="mt-6 flex justify-end gap-2"><button onClick={() => setLogoutConfirmOpen(false)} className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-semibold text-gray-700">Stay signed in</button><button onClick={async () => { setLogoutConfirmOpen(false); await handleLogout(); }} disabled={loggingOut} className="rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{loggingOut ? 'Signing out...' : 'Sign out'}</button></div>
                    </div>
                </div>
            )}
        </header>
    );
}
