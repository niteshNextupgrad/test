'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import useAuth from '@/hooks/useAuth';

export default function AuthGuard({ children }) {
    const router = useRouter();
    const { isLoggedIn, isHydrated } = useAuth();

    console.log('Auth Status:', { isLoggedIn, isHydrated });

    useEffect(() => {
        if (isHydrated && !isLoggedIn) {
            router.replace('/login');
        }
    }, [isHydrated, isLoggedIn, router]);

    if (!isHydrated || !isLoggedIn) {
        return null;
    }

    return children;
}