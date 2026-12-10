import SellerShell from '@/components/seller/SellerShell';

export const metadata = {
  title: 'Seller Centre',
  description: 'Manage seller products and orders.',
  robots: { index: false, follow: false },
};

export default function SellerLayout({ children }) {
  return <SellerShell>{children}</SellerShell>;
}
