import type { Metadata, Viewport } from 'next';
import { Instrument_Sans, Spline_Sans_Mono } from 'next/font/google';
import { Analytics } from '@vercel/analytics/react';
import './globals.css';

const body = Instrument_Sans({
  subsets: ['latin'],
  variable: '--font-body',
});
const mono = Spline_Sans_Mono({
  subsets: ['latin'],
  variable: '--font-mono',
});

const title = 'Damilola Oduronbi: product engineer';
const description =
  'I build products, and better ways to build them. Software engineering, product thinking and AI-native workflows: from ambiguous problems to working software.';

export const metadata: Metadata = {
  metadataBase: new URL('https://www.doduronbi.com'),
  title,
  description,
  alternates: { canonical: '/' },
  openGraph: {
    type: 'website',
    url: '/',
    siteName: 'Damilola Oduronbi',
    title,
    description,
    locale: 'en_GB',
  },
  twitter: {
    card: 'summary_large_image',
    title,
    description,
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: dark)', color: '#171717' },
    { media: '(prefers-color-scheme: light)', color: '#f6f5f1' },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang='en-GB'>
      <body className={`${body.variable} ${mono.variable}`}>
        {children}
        <Analytics />
      </body>
    </html>
  );
}
