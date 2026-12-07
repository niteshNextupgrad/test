
import './globals.css';
import { Fraunces, DM_Sans } from 'next/font/google';
import { Toaster } from 'sonner';
import ConditionalLayout from '@/components/layout/ConditionalLayout';
import PwaRegister from '@/components/ui/PwaRegister';

const heading = Fraunces({
    subsets: ['latin'],
    variable: '--font-heading',
    display: 'swap',
});

const body = DM_Sans({
    subsets: ['latin'],
    variable: '--font-body',
    display: 'swap',
});

export const viewport = { themeColor: '#24543f' };

export const metadata = {
    title: 'MyStore | Quality products, delivered fast',
    description:
        'Shop clothing, electronics and home essentials with free shipping on orders of ₹500 or more.',
    manifest: '/manifest.json',
    icons: { apple: '/icons/mystore-192.png' },
    appleWebApp: { capable: true, statusBarStyle: 'default', title: 'MyStore' },
};

export default function RootLayout({ children }) {
    return (
        <html lang="en" className={`${heading.variable} ${body.variable}`}>
            <body className="min-h-screen">
                <PwaRegister />

                <ConditionalLayout>
                    {children}
                </ConditionalLayout>

                <Toaster
                    toastOptions={{
                        style: {
                            borderRadius: '10px',
                            padding: '12px 16px',
                            fontSize: '14px',
                        },
                        classNames: {
                            success: 'toast-success',
                            error: 'toast-error',
                        },
                    }}
                />

            </body>
        </html>
    );
}
