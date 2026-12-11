'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import useAuth from '@/hooks/useAuth';
import { ADMIN_ROLES, normalizeRole } from '@/lib/admin-config';

// Shows the page only to visitors who are NOT signed in; everyone else is sent to their dashboard.
export default function GuestGuard({ children }) {
  const router = useRouter();
  const { user, isLoggedIn, isHydrated } = useAuth();

  useEffect(() => {
    if (!isHydrated || !isLoggedIn) return;
    const role = normalizeRole(user?.role);
    router.replace(ADMIN_ROLES.includes(role) ? '/admin' : role === 'seller' ? '/seller' : '/profile');
  }, [isHydrated, isLoggedIn, user?.role, router]);

  if (!isHydrated || isLoggedIn) return null;
  return children;
}
