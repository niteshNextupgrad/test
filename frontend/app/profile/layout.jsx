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
    if (ADMIN_ROLES.includes(normalizeRole(user?.role))) {
      router.replace('/admin');
    }
  }, [isHydrated, user?.role, router]);

  if (!isHydrated || ADMIN_ROLES.includes(normalizeRole(user?.role))) return null;
  return children;
}

export default function ProfileLayout({ children }) {
  return (
    <AuthGuard>
      <CustomerProfileGuard>{children}</CustomerProfileGuard>
    </AuthGuard>
  );
}
