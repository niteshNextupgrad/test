
'use client';

import { useState } from 'react';

import useAuth from '@/hooks/useAuth';

import AdminGuard from '@/components/admin/AdminGuard';
import AdminSidebar from '@/components/admin/AdminSidebar';
import AdminTopbar from '@/components/admin/AdminTopbar';

export default function AdminShell({ children }) {
    const { user } = useAuth();

    const displayUser =
        process.env.NODE_ENV === 'development' &&
        process.env.NEXT_PUBLIC_ADMIN_PREVIEW === 'true'
            ? {
                name: 'Demo Super Admin',
                email: 'admin@demo.com',
                role: 'superadmin',
            }
            : user;

    const [mobileOpen, setMobileOpen] = useState(false);
    const [collapsed, setCollapsed] = useState(false);

    return (
        <AdminGuard>
            <div className="admin-shell min-h-screen bg-[#f5f6f8]">

                <div className="flex min-h-screen">

                    <AdminSidebar
                        user={displayUser}
                        mobileOpen={mobileOpen}
                        setMobileOpen={setMobileOpen}
                        collapsed={collapsed}
                        setCollapsed={setCollapsed}
                    />

                    <div className="min-w-0 flex-1">

                        <AdminTopbar
                            user={displayUser}
                            setMobileOpen={setMobileOpen}
                        />

                        <main className="admin-workspace min-h-[calc(100vh-76px)] p-4 sm:p-6 lg:p-8">

                            <div className="mx-auto w-full max-w-[1600px]">
                                {children}
                            </div>

                        </main>

                    </div>

                </div>

            </div>
        </AdminGuard>
    );
}
