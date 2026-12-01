
import './globals.css';
import { Fraunces, DM_Sans } from 'next/font/google';
import { Toaster } from 'sonner';
import ConditionalLayout from '@/components/layout/ConditionalLayout';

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

export const metadata = {
    title: 'MyStore | Quality products, delivered fast',
    description:
        'Premium clothing, electronics and home essentials with free shipping over $50.',
};

export default function RootLayout({ children }) {
    return (
        <html lang="en" className={`${heading.variable} ${body.variable}`}>
            <body className="min-h-screen">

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
