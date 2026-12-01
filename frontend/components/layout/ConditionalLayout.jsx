
'use client';

import { usePathname } from 'next/navigation';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';

export default function ConditionalLayout({ children }) {
    const pathname = usePathname();

    const isAdminRoute =
        pathname === '/admin' ||
        pathname.startsWith('/admin/');

    // Admin routes should not show the storefront layout.
    if (isAdminRoute) {
        return children;
    }

    // Customer-facing storefront layout.
    return (
        <div className="flex min-h-screen flex-col">
            <Header />

            <main className="flex-grow">
                {children}
            </main>

            <Footer />
        </div>
    );
}
