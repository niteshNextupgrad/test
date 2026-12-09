'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import AuthGuard from '@/components/auth/AuthGuard';
import useAuth from '@/hooks/useAuth';
import { ADMIN_ROLES, normalizeRole } from '@/lib/admin-config';

function CustomerProfileGuard({ children }) {
  const router = useRouter();
  const { user, isHydrated } = useAuth();

  useEffect(() => {
    if (!isHydrated) return;
    const role = normalizeRole(user?.role);
    if (ADMIN_ROLES.includes(role)) router.replace('/admin');
    else if (role === 'seller') router.replace('/seller');
  }, [isHydrated, user?.role, router]);

  const role = normalizeRole(user?.role);
  if (!isHydrated || ADMIN_ROLES.includes(role) || role === 'seller') return null;
  return children;
}

export default function ProfileLayout({ children }) {
  return (
    <AuthGuard>
      <CustomerProfileGuard>{children}</CustomerProfileGuard>
    </AuthGuard>
  );
}
