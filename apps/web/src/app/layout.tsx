import type { Metadata } from 'next';
import './globals.css';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { LanguageProvider } from '@/lib/i18n';
import { MobileCtaBar } from '@/components/ui/MobileCtaBar';
import { ToastProvider } from '@/lib/toast';
import { ScrollProgress } from '@/components/ui/ScrollProgress';
import { MaintenanceGate } from '@/components/layout/MaintenanceGate';

// Fonts: system stacks defined in globals.css (--font-sans / --font-display).
// This avoids a hard build-time/runtime dependency on Google Fonts, keeps
// first paint fast on 4G in the hills, and works fully offline (PWA).
// If Plus Jakarta Sans / Fraunces are installed locally they are preferred automatically.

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
  manifest: '/manifest.webmanifest',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="min-h-screen bg-sand-50 text-ink-900 antialiased">
        {/* Pre-paint: apply saved theme before first render (no white flash in dark mode) */}
        <script dangerouslySetInnerHTML={{ __html: `try{var t=localStorage.getItem('giricab_theme');if(t==='dark'){document.documentElement.classList.add('dark')}document.documentElement.style.background=t==='dark'?'#0E1714':'#FCFAF7'}catch(e){}` }} />
        <script dangerouslySetInnerHTML={{ __html: `if('serviceWorker' in navigator){window.addEventListener('load',()=>navigator.serviceWorker.register('/sw.js').catch(()=>{}))}` }} />
        <LanguageProvider>
          <ToastProvider>
          <ScrollProgress />
          <Header />
          <main className="min-h-[calc(100vh-80px)]"><MaintenanceGate>{children}</MaintenanceGate></main>
          <Footer />
          <MobileCtaBar />
          </ToastProvider>
        </LanguageProvider>
      </body>
    </html>
  );
}
