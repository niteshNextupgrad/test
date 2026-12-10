import './globals.css';
import { Fraunces, DM_Sans } from 'next/font/google';
import { Toaster } from 'sonner';
import ConditionalLayout from '@/components/layout/ConditionalLayout';
import PwaRegister from '@/components/ui/PwaRegister';
import ThemeProvider from '@/components/ui/ThemeProvider';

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

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';

export const viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#24543f' },
    { media: '(prefers-color-scheme: dark)', color: '#111714' },
  ],
};

export const metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: 'MyStore | Quality products, delivered fast',
    template: '%s | MyStore',
  },
  description:
    'Discover clothing, electronics, mobiles and home essentials at MyStore. Explore quality products, compare prices and shop online.',
  applicationName: 'MyStore',
  category: 'shopping',
  manifest: '/manifest.json',
  icons: {
    icon: '/favicon.ico',
    apple: '/icons/mystore-192.png',
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'MyStore',
  },
  formatDetection: {
    telephone: false,
    address: false,
    email: false,
  },
  openGraph: {
    type: 'website',
    siteName: 'MyStore',
    title: 'MyStore | Quality products, delivered fast',
    description: 'Discover quality products across fashion, electronics and home essentials.',
    images: [{ url: '/icons/mystore-512.png', width: 512, height: 512, alt: 'MyStore' }],
  },
  twitter: {
    card: 'summary',
    title: 'MyStore | Quality products, delivered fast',
    description: 'Discover quality products across fashion, electronics and home essentials.',
    images: ['/icons/mystore-512.png'],
  },
};

const themeBootstrap = `
(() => {
  try {
    const saved = localStorage.getItem('mystore-theme') || 'light';
    const systemDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    const dark = saved === 'dark' || (saved === 'system' && systemDark);
    document.documentElement.classList.toggle('dark', dark);
    document.documentElement.style.colorScheme = dark ? 'dark' : 'light';
  } catch (_) {}
})();`;

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning className={`${heading.variable} ${body.variable}`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeBootstrap }} />
      </head>
      <body className="min-h-screen">
        {/* <a
          href="#main-content"
          className="skip-link"
        >
          Skip to main content
        </a> */}
        <ThemeProvider>
          <PwaRegister />
          <ConditionalLayout>{children}</ConditionalLayout>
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
        </ThemeProvider>
      </body>
    </html>
  );
}
