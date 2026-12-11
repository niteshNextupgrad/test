import GuestGuard from '@/components/auth/GuestGuard';

export const metadata = {
  title: 'Create account',
  robots: { index: false, follow: false },
};

export default function RegisterLayout({ children }) {
  return <GuestGuard>{children}</GuestGuard>;
}
