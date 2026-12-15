'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, Info, X, XCircle } from 'lucide-react';
import { cn } from '@/lib/utils';

export type ToastType = 'success' | 'error' | 'info';

interface ToastItem {
  id: number;
  message: string;
  type: ToastType;
}

const TOAST_EVENT = 'giricab-toast';

/**
 * Fire-and-forget toast from anywhere (components, event handlers):
 *   toast('Account created — please login to continue')
 * Listens via ToastProvider mounted in the root layout.
 */
export function toast(message: string, type: ToastType = 'success'): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(
    new CustomEvent(TOAST_EVENT, {
      detail: { id: Date.now() + Math.random(), message, type },
    }),
  );
}

const ICONS: Record<ToastType, typeof CheckCircle2> = {
  success: CheckCircle2,
  error: XCircle,
  info: Info,
};

const TONES: Record<ToastType, string> = {
  success: 'bg-brand-700 text-white dark:bg-brand-600',
  error: 'bg-red-600 text-white dark:bg-red-500',
  info: 'bg-ink-950 text-white dark:bg-white dark:text-ink-950',
};

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);

  useEffect(() => {
    const onToast = (e: Event) => {
      const detail = (e as CustomEvent<ToastItem>).detail;
      if (!detail?.message) return;
      const item: ToastItem = {
        id: detail.id || Date.now() + Math.random(),
        message: detail.message,
        type: detail.type || 'success',
      };
      setItems((list) => [...list.slice(-2), item]);
      window.setTimeout(() => {
        setItems((list) => list.filter((t) => t.id !== item.id));
      }, 4200);
    };
    window.addEventListener(TOAST_EVENT, onToast);
    return () => window.removeEventListener(TOAST_EVENT, onToast);
  }, []);

  return (
    <>
      {children}
      <div
        className="pointer-events-none fixed inset-x-0 bottom-5 z-[140] flex flex-col items-center gap-2 px-4"
        aria-live="polite"
      >
        <AnimatePresence>
          {items.map((t) => {
            const Icon = ICONS[t.type];
            return (
              <motion.div
                key={t.id}
                layout
                initial={{ opacity: 0, y: 16, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 8, scale: 0.97 }}
                transition={{ type: 'spring', stiffness: 400, damping: 32 }}
                className={cn(
                  'pointer-events-auto flex max-w-md items-center gap-2.5 rounded-full py-3 pl-4 pr-2.5 text-sm font-semibold shadow-[0_16px_40px_rgba(18,40,32,0.35)]',
                  TONES[t.type],
                )}
                role="status"
              >
                <Icon className="h-5 w-5 flex-none" aria-hidden />
                <span className="flex-1">{t.message}</span>
                <button
                  type="button"
                  aria-label="Dismiss notification"
                  onClick={() => setItems((list) => list.filter((x) => x.id !== t.id))}
                  className="rounded-full p-1 opacity-80 transition hover:bg-white/20 hover:opacity-100"
                >
                  <X className="h-4 w-4" aria-hidden />
                </button>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </>
  );
}
