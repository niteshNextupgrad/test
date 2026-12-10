'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import useAuth from '@/hooks/useAuth';
import { googleLogin } from '@/services/api';

const CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
const ADMIN_LIKE_ROLES = ['admin', 'superadmin', 'product_manager', 'order_manager', 'support_staff', 'marketing_manager'];

export default function SocialButtons() {
  const wrapRef = useRef(null);
  const buttonRef = useRef(null);
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  const { setUser } = useAuth();

  useEffect(() => {
    if (!CLIENT_ID) return;
    let active = true;

    const render = () => {
      if (!active || !window.google?.accounts?.id || !buttonRef.current) return;

      window.google.accounts.id.initialize({
        client_id: CLIENT_ID,
        callback: async (response) => {
          setBusy(true);
          try {
            const result = await googleLogin(response.credential);
            if (!result?.success) throw Error(result?.message || 'Google sign-in failed');
            setUser(result.data);
            toast.success('Signed in with Google');
            const role = result.data.role;
            router.replace(
              ADMIN_LIKE_ROLES.includes(role) ? '/admin' : role === 'seller' ? '/seller' : '/profile'
            );
          } catch (e) {
            toast.error(e.response?.data?.message || e.message || 'Google sign-in failed');
          } finally {
            setBusy(false);
          }
        },
      });

      // Google only allows widths up to 400px; match the form width when it is narrower.
      const available = Math.floor(wrapRef.current?.offsetWidth || 400);
      const isDark = document.documentElement.classList.contains('dark');

      buttonRef.current.innerHTML = '';
      window.google.accounts.id.renderButton(buttonRef.current, {
        theme: isDark ? 'filled_black' : 'outline',
        size: 'large',
        shape: 'pill',
        text: 'continue_with',
        logo_alignment: 'center',
        width: Math.min(400, available),
      });
    };

    if (window.google?.accounts?.id) {
      render();
      return () => { active = false; };
    }

    const existing = document.querySelector('script[data-google-identity]');
    if (existing) {
      existing.addEventListener('load', render);
      return () => { active = false; existing.removeEventListener('load', render); };
    }

    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.dataset.googleIdentity = 'true';
    script.onload = render;
    document.head.appendChild(script);
    return () => { active = false; };
  }, [router, setUser]);

  return (
    <div ref={wrapRef} className="mt-7">
      <div className="flex items-center gap-4 text-xs font-medium uppercase tracking-wider text-ink-mute">
        <span className="h-px flex-1 bg-line" />
        or continue with
        <span className="h-px flex-1 bg-line" />
      </div>

      {CLIENT_ID ? (
        <div className="mt-5 flex min-h-[44px] items-center justify-center">
          <div ref={buttonRef} />
          {busy && <span className="ml-3 text-xs text-ink-mute">Signing in...</span>}
        </div>
      ) : (
        <p className="mt-4 text-center text-xs text-ink-mute">
          Google sign-in is not configured. Set GOOGLE_CLIENT_ID on the backend and NEXT_PUBLIC_GOOGLE_CLIENT_ID on the frontend.
        </p>
      )}
    </div>
  );
}