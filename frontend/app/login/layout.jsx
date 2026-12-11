import GuestGuard from '@/components/auth/GuestGuard';

export const metadata = {
  title: 'Sign in',
  robots: { index: false, follow: false },
};

export default function LoginLayout({ children }) {
  return <GuestGuard>{children}</GuestGuard>;
}
