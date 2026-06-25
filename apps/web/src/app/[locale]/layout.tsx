import type { Metadata, Viewport } from 'next';
import { Inter } from 'next/font/google';
import { NextIntlClientProvider } from 'next-intl';
import { getMessages, getTranslations } from 'next-intl/server';
import { Toaster } from 'react-hot-toast';
import { Providers } from '@/components/providers/Providers';
import '@/app/globals.css';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
});

export async function generateMetadata({
  params: { locale },
}: {
  params: { locale: string };
}): Promise<Metadata> {
  const t = await getTranslations({ locale, namespace: 'app' });

  return {
    title: {
      default: t('name'),
      template: `%s | ${t('name')}`,
    },
    description: t('description'),
    manifest: '/manifest.json',
    icons: {
      icon: '/icons/icon-192x192.png',
      apple: '/icons/apple-touch-icon.png',
    },
    keywords: [
      'একাত্তর',
      'Ekattore',
      'বাংলাদেশ সোশ্যাল মিডিয়া',
      'Bangladesh social media',
      'বাংলা সামাজিক মাধ্যম',
    ],
    openGraph: {
      type: 'website',
      title: t('name'),
      description: t('tagline'),
      siteName: t('name'),
      locale: locale === 'bn' ? 'bn_BD' : 'en_US',
    },
    twitter: {
      card: 'summary_large_image',
      title: t('name'),
      description: t('tagline'),
    },
    robots: {
      index: true,
      follow: true,
    },
  };
}

export const viewport: Viewport = {
  themeColor: '#006A4E',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
};

export default async function RootLayout({
  children,
  params: { locale },
}: {
  children: React.ReactNode;
  params: { locale: string };
}) {
  const messages = await getMessages();

  return (
    <html lang={locale} dir="ltr" className="light" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Hind+Siliguri:wght@300;400;500;600;700&family=Inter:wght@300;400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body
        className={`${inter.variable} font-sans bg-slate-100 dark:bg-surface-900 text-slate-900 dark:text-white antialiased min-h-screen`}
        suppressHydrationWarning
      >
        <NextIntlClientProvider messages={messages}>
          <Providers>
            {children}
            <Toaster
              position="top-right"
              toastOptions={{
                duration: 4000,
                style: {
                  background: '#fff',
                  color: '#1e293b',
                  border: '1px solid rgba(15,23,42,0.08)',
                  borderRadius: '12px',
                  padding: '12px 16px',
                  fontSize: '14px',
                  boxShadow: '0 4px 20px rgba(0,0,0,0.08)',
                },
                success: {
                  iconTheme: {
                    primary: '#006A4E',
                    secondary: '#fff',
                  },
                },
                error: {
                  iconTheme: {
                    primary: '#F42A41',
                    secondary: '#fff',
                  },
                },
              }}
            />
          </Providers>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
