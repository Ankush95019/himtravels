'use client';
import { createContext, useContext, useEffect, useState, ReactNode } from 'react';

export type Lang = 'en' | 'hi' | 'pa';
const KEY = 'giricab_lang';

const DICT: Record<Lang, Record<string, string>> = {
  en: { routes: 'Popular routes', how: 'How it works', why: 'Why GiriCab', bookings: 'My bookings', deals: 'Empty-leg deals', road: 'Road board', seats: 'Seat sharing', care: 'Care Ride', support: 'Support', book: 'Book a cab', tagline: 'Hill rides, done right' },
  hi: { routes: 'लोकप्रिय रूट', how: 'कैसे काम करता है', why: 'GiriCab ही क्यों', bookings: 'मेरी बुकिंग', deals: 'खाली-रिटर्न डील', road: 'सड़क स्थिति', seats: 'सीट शेयरिंग', care: 'केयर राइड', support: 'सहायता', book: 'कैब बुक करें', tagline: 'पहाड़ों की सवारी, सही तरीके से' },
  pa: { routes: 'ਮਸ਼ਹੂਰ ਰਸਤੇ', how: 'ਕਿਵੇਂ ਕੰਮ ਕਰਦਾ ਹੈ', why: 'GiriCab ਹੀ ਕਿਉਂ', bookings: 'ਮੇਰੀਆਂ ਬੁੱਕਿੰਗਾਂ', deals: 'ਖਾਲੀ-ਵਾਪਸੀ ਡੀਲਾਂ', road: 'ਸੜਕ ਹਾਲਤ', seats: 'ਸੀਟ ਸ਼ੇਅਰਿੰਗ', care: 'ਕੇਅਰ ਰਾਈਡ', support: 'ਸਹਾਇਤਾ', book: 'ਕੈਬ ਬੁੱਕ ਕਰੋ', tagline: 'ਪਹਾੜਾਂ ਦੀ ਸਵਾਰੀ, ਸਹੀ ਤਰੀਕੇ ਨਾਲ' },
};

const Ctx = createContext<{ lang: Lang; setLang: (l: Lang) => void; t: (k: string) => string }>({ lang: 'en', setLang: () => {}, t: (k) => DICT.en[k] || k });

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>('en');
  useEffect(() => { const v = localStorage.getItem(KEY) as Lang | null; if (v && DICT[v]) setLangState(v); }, []);
  const setLang = (l: Lang) => { setLangState(l); try { localStorage.setItem(KEY, l); } catch {} document.documentElement.lang = l === 'en' ? 'en' : l === 'hi' ? 'hi' : 'pa'; };
  return <Ctx.Provider value={{ lang, setLang, t: (k) => DICT[lang][k] || DICT.en[k] || k }}>{children}</Ctx.Provider>;
}
export const useLang = () => useContext(Ctx);
