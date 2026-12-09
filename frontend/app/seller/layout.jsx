import SellerShell from '@/components/seller/SellerShell';
export const metadata={title:'Seller Centre | MyStore',description:'Manage seller products and orders.'};
export default function SellerLayout({children}){return <SellerShell>{children}</SellerShell>;}
