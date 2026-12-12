import type { Metadata } from 'next';
import { Plus_Jakarta_Sans, Fraunces } from 'next/font/google';
import './globals.css';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';

const sans = Plus_Jakarta_Sans({
  subsets: ['latin'],
  variable: '--font-sans',
  display: 'swap',
});

const display = Fraunces({
  subsets: ['latin'],
  variable: '--font-display',
  display: 'swap',
});

export const metadata: Metadata = {
  metadataBase: new URL('https://giricab.in'),
  title: {
    default: 'GiriCab — Hill Rides, Done Right | Himachal ↔ Chandigarh Taxi',
    template: '%s | GiriCab',
  },
  description:
    'Book reliable one-way and round-trip taxis between Chandigarh and Himachal Pradesh. Transparent fares, hill-certified drivers, live tracking, and 24x7 support. Shimla, Manali, Dharamshala & more.',
  keywords: [
    'Chandigarh to Shimla taxi',
    'Chandigarh to Manali cab',
    'Himachal taxi service',
    'one way cab Chandigarh',
    'Chandigarh airport to Shimla taxi',
    'Dharamshala taxi from Chandigarh',
    'GiriCab',
  ],
  openGraph: {
    title: 'GiriCab — Hill Rides, Done Right',
    description: 'Transparent, reliable taxi booking for Himachal ↔ Chandigarh. No hidden charges. Hill-certified drivers.',
    type: 'website',
    locale: 'en_IN',
    siteName: 'GiriCab',
  },
  other: {
    'theme-color': '#1F5C45',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${sans.variable} ${display.variable}`}>
      <body className="min-h-screen bg-sand-50 text-ink-900 antialiased">
        <Header />
        <main className="min-h-[calc(100vh-80px)]">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
