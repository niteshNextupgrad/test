
'use client';

import { useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';

import useAuth from '@/hooks/useAuth';
import { getprofileData, getMyAdminPermissions } from '@/services/api';

import {
    ADMIN_ROLES,
    normalizeRole,
} from '@/lib/admin-config';

const ADMIN_PREVIEW =
    process.env.NODE_ENV === 'development' &&
    process.env.NEXT_PUBLIC_ADMIN_PREVIEW === 'true';

const ROUTE_PERMISSIONS = [
    ['/admin/products', 'products'],
    ['/admin/categories', 'categories'],
    ['/admin/brands', 'brands'],
    ['/admin/inventory', 'inventory'],
    ['/admin/orders', 'orders'],
    ['/admin/returns', 'returns'],
    ['/admin/refunds', 'refunds'],
    ['/admin/payments', 'payments'],
    ['/admin/customers', 'customers'],
    ['/admin/reviews', 'reviews'],
    ['/admin/coupons', 'coupons'],
    ['/admin/campaigns', 'campaigns'],
    ['/admin/banners', 'banners'],
    ['/admin/newsletter', 'newsletter'],
    ['/admin/reports', 'reports'],
    ['/admin/admin-users', 'admin_users'],
    ['/admin/roles', 'roles'],
    ['/admin/settings', 'settings'],
    ['/admin/activity-logs', 'activity_logs'],
    ['/admin/questions', 'questions'],
];

const getRequiredPermission = (pathname) => {
    const matchedRoute = ROUTE_PERMISSIONS.find(([route]) =>
        pathname === route || pathname.startsWith(`${route}/`)
    );

    if (matchedRoute) return matchedRoute[1];

    if (
        pathname === '/admin' ||
        pathname === '/admin/profile'
    ) {
        return 'dashboard';
    }

    return null;
};

export default function AdminGuard({ children }) {
    const router = useRouter();
    const pathname = usePathname();

    const {
        isLoggedIn,
        isHydrated,
        setUser,
        logout,
    } = useAuth();

    const [checking, setChecking] = useState(!ADMIN_PREVIEW);
    const [authorized, setAuthorized] = useState(ADMIN_PREVIEW);
    const [verifiedRole, setVerifiedRole] = useState(
        ADMIN_PREVIEW ? 'superadmin' : ''
    );
    const [verifiedPermissions, setVerifiedPermissions] = useState(ADMIN_PREVIEW ? ['*'] : []);
    const [permissionsLoaded, setPermissionsLoaded] = useState(ADMIN_PREVIEW);

    useEffect(() => {
        if (ADMIN_PREVIEW) {
            setAuthorized(true);
            setVerifiedRole('superadmin');
            setVerifiedPermissions(['*']);
            setPermissionsLoaded(true);
            setChecking(false);
            return;
        }

        if (!isHydrated) return;

        let isMounted = true;

        const verifyAdmin = async () => {
            try {
                if (!isLoggedIn) {
                    router.replace('/login');
                    return;
                }

                const res = await getprofileData();

                if (!res?.success) {
                    throw new Error('Unable to verify session');
                }

                const latestUser = res.data?.user || res.data;

                if (!latestUser) {
                    throw new Error('User information not found');
                }

                const role = normalizeRole(latestUser.role);
                if (!ADMIN_ROLES.includes(role)) {
                    router.replace('/access-denied');
                    return;
                }
                const permissionsResponse = await getMyAdminPermissions();
                if (!permissionsResponse?.success) throw new Error('Unable to verify admin permissions');
                const permissions = permissionsResponse.data || [];

                if (isMounted) {
                    setUser(latestUser);
                    setVerifiedRole(role);
                    setVerifiedPermissions(permissions);
                    setPermissionsLoaded(true);
                    setAuthorized(true);
                }

            } catch (error) {
                console.error('Admin authentication error:', error);

                if (isMounted) {
                    logout();
                    router.replace('/login');
                }

            } finally {
                if (isMounted) {
                    setChecking(false);
                }
            }
        };

        verifyAdmin();

        return () => {
            isMounted = false;
        };

    }, [
        isHydrated,
        isLoggedIn,
        router,
        setUser,
        logout,
    ]);

    const permissionAllowed = (permission) => {
        if (!permission) return false;
        if (verifiedPermissions.includes('*')) return true;
        const backendKey = permission === 'dashboard' ? 'dashboard.view' : permission === 'reports' ? 'reports.view' : `${permission}.manage`;
        return verifiedPermissions.includes(backendKey);
    };

    useEffect(() => {
        if (!authorized || !verifiedRole || !permissionsLoaded) return;
        const permission = getRequiredPermission(pathname);
        if (!permissionAllowed(permission)) router.replace('/access-denied');
    }, [pathname, authorized, verifiedRole, verifiedPermissions, permissionsLoaded, router]);

    if (!ADMIN_PREVIEW && (!isHydrated || checking || !authorized || !permissionsLoaded)) {
        return (
            <div className="flex min-h-screen items-center justify-center bg-[#f7f8fa]">
                <div className="text-center">
                    <div className="mx-auto h-9 w-9 animate-spin rounded-full border-4 border-emerald-100 border-t-emerald-700" />

                    <p className="mt-4 text-sm text-gray-500">
                        Verifying admin access...
                    </p>
                </div>
            </div>
        );
    }

    if (
        !authorized ||
        !permissionAllowed(getRequiredPermission(pathname))
    ) {
        return null;
    }

    return children;
}
