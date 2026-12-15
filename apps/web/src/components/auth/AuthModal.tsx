'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { X, Mail, Phone, KeyRound, User, Loader2, ShieldCheck, Mountain } from 'lucide-react';
import { api } from '@/lib/api';
import { setCustomerSession } from '@/lib/customer-session';
import { lockScroll, unlockScroll } from '@/lib/scroll-lock';
import { toast } from '@/lib/toast';
import { cn } from '@/lib/utils';

declare global {
  interface Window {
    google?: any;
  }
}

type Method = 'google' | 'email' | 'phone';

const GOOGLE_CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || '';

let gisPromise: Promise<any> | null = null;
function loadGoogleScript(): Promise<any> {
  if (typeof window === 'undefined') return Promise.resolve(null);
  if (window.google?.accounts?.id) return Promise.resolve(window.google);
  if (!gisPromise) {
    gisPromise = new Promise((resolve) => {
      const script = document.createElement('script');
      script.src = 'https://accounts.google.com/gsi/client';
      script.async = true;
      script.onload = () => resolve(window.google || null);
      script.onerror = () => resolve(null);
      document.head.appendChild(script);
    });
  }
  return gisPromise;
}

function GoogleMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path fill="#4285F4" d="M23.5 12.3c0-.9-.1-1.5-.3-2.2H12v4.3h6.5a5.6 5.6 0 0 1-2.4 3.7v3h3.9c2.3-2.1 3.5-5.2 3.5-8.8z" />
      <path fill="#34A853" d="M12 24c3.2 0 5.9-1.1 7.9-2.9l-3.9-3c-1 .7-2.4 1.2-4 1.2-3.1 0-5.7-2.1-6.6-4.9H1.3v3.1A12 12 0 0 0 12 24z" />
      <path fill="#FBBC05" d="M5.4 14.4A7.2 7.2 0 0 1 5 12c0-.8.1-1.6.4-2.4V6.5H1.3a12 12 0 0 0 0 11l4.1-3.1z" />
      <path fill="#EA4335" d="M12 4.7c1.8 0 3 .8 3.7 1.4l3.3-3.2A11.9 11.9 0 0 0 12 0 12 12 0 0 0 1.3 6.5l4.1 3.1C6.3 6.8 8.9 4.7 12 4.7z" />
    </svg>
  );
}

/**
 * Customer login / register modal: Google (GIS), Email + password,
 * or Phone OTP. On success stores the customer session and closes;
 * the Header reacts via the customer-session subscription.
 */
export function AuthModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const reduce = useReducedMotion();
  const [method, setMethod] = useState<Method>('google');
  const [emailMode, setEmailMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [googleNote, setGoogleNote] = useState('');
  const googleBtnRef = useRef<HTMLDivElement>(null);

  const finish = useCallback(
    (res: any) => {
      const token = res?.accessToken || res?.data?.accessToken;
      const user = res?.user || res?.data?.user;
      if (!token || !user) throw new Error('Sign-in failed. Please try again.');
      setCustomerSession({ token, user });
      toast(`Welcome${user.name ? `, ${String(user.name).split(' ')[0]}` : ''}! You're logged in.`);
      onClose();
    },
    [onClose],
  );

  // Google Identity Services button (when a client id is configured).
  useEffect(() => {
    if (!open || method !== 'google') return;
    let alive = true;
    if (!GOOGLE_CLIENT_ID) {
      setGoogleNote('Google sign-in switches on with the production Google client ID at launch. Email or phone works right away.');
      return;
    }
    setGoogleNote('');
    void (async () => {
      const g = await loadGoogleScript();
      if (!alive || !g?.accounts?.id || !googleBtnRef.current) return;
      g.accounts.id.initialize({
        client_id: GOOGLE_CLIENT_ID,
        callback: async (resp: any) => {
          setBusy(true);
          setError('');
          try {
            finish(await api.loginGoogle(resp.credential));
          } catch (err: any) {
            setError(err?.message || 'Google sign-in failed. Please try again.');
            setBusy(false);
          }
        },
      });
      googleBtnRef.current.innerHTML = '';
      g.accounts.id.renderButton(googleBtnRef.current, {
        theme: 'outline',
        size: 'large',
        width: 300,
        text: 'continue_with',
        shape: 'pill',
      });
    })();
    return () => { alive = false; };
  }, [open, method, finish]);

  // Escape + body scroll lock while open.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    lockScroll();
    return () => {
      document.removeEventListener('keydown', onKey);
      unlockScroll();
    };
  }, [open, onClose]);

  const fail = (err: any, fallback: string) => setError(err?.message || fallback);

  const submitEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      if (emailMode === 'register') {
        await api.registerEmail({ name: name.trim(), email: email.trim(), password });
        toast('Account created successfully — please login to continue.');
        setEmailMode('login');
        setPassword('');
        setBusy(false);
        return;
      }
      finish(await api.loginEmail({ email: email.trim(), password }));
    } catch (err: any) {
      fail(err, emailMode === 'register' ? 'Could not create your account.' : 'Sign-in failed.');
      setBusy(false);
    }
  };

  const sendOtp = async () => {
    setBusy(true);
    setError('');
    try {
      await api.requestOtp({ phone: phone.trim(), purpose: 'LOGIN' });
      setOtpSent(true);
    } catch (err: any) {
      fail(err, 'Could not send the OTP. Check the number and try again.');
    } finally {
      setBusy(false);
    }
  };

  const verifyOtpNow = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      finish(await api.verifyOtp({ phone: phone.trim(), code: otp.trim(), purpose: 'LOGIN' }));
    } catch (err: any) {
      fail(err, 'Invalid OTP. Please try again.');
      setBusy(false);
    }
  };

  const tabs: { key: Method; label: string }[] = [
    { key: 'google', label: 'Google' },
    { key: 'email', label: 'Email' },
    { key: 'phone', label: 'Phone' },
  ];

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[120] flex items-end justify-center p-3 sm:items-center"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          role="dialog"
          aria-modal="true"
          aria-label="Login or register"
        >
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            className="absolute inset-0 bg-ink-950/60 backdrop-blur-sm"
          />
          <motion.div
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: 28, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, y: 16, scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 340, damping: 30 }}
            className="card card-3d relative max-h-[92dvh] w-full max-w-md overflow-y-auto p-6 sm:p-7"
          >
            <button
              type="button"
              onClick={onClose}
              aria-label="Close login"
              className="absolute right-4 top-4 rounded-full p-1.5 text-[#7A8783] transition hover:bg-sand-100 hover:text-ink-900 dark:hover:bg-white/10"
            >
              <X className="h-5 w-5" aria-hidden />
            </button>

            <div className="flex items-center gap-2.5">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 to-brand-700 text-white shadow-soft">
                <Mountain className="h-5 w-5" aria-hidden />
              </span>
              <div>
                <p className="font-display text-xl font-semibold leading-tight text-ink-950">Welcome to GiriCab</p>
                <p className="text-xs text-[#7A8783]">Login for faster booking &amp; trip tracking</p>
              </div>
            </div>

            {/* Method tabs */}
            <div className="mt-5 flex rounded-full bg-sand-100 p-1 dark:bg-white/5" role="tablist" aria-label="Sign-in method">
              {tabs.map((t) => (
                <button
                  key={t.key}
                  role="tab"
                  aria-selected={method === t.key}
                  type="button"
                  onClick={() => { setMethod(t.key); setError(''); }}
                  className={cn(
                    'relative flex-1 rounded-full px-3 py-2 text-sm font-semibold transition-colors',
                    method === t.key ? 'text-white' : 'text-[#5A6A66] hover:text-brand-700 dark:text-[#B9CBC2]',
                  )}
                >
                  {method === t.key && (
                    <motion.span
                      layoutId="auth-tab-pill"
                      className="absolute inset-0 rounded-full bg-gradient-to-r from-brand-600 to-brand-500 shadow"
                      transition={{ type: 'spring', stiffness: 480, damping: 38 }}
                    />
                  )}
                  <span className="relative z-10">{t.label}</span>
                </button>
              ))}
            </div>

            <AnimatePresence>
              {error && (
                <motion.p
                  key="err"
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  role="alert"
                  className="mt-4 rounded-xl bg-red-50 px-3.5 py-2.5 text-sm font-medium text-red-600 dark:bg-red-500/10"
                >
                  {error}
                </motion.p>
              )}
            </AnimatePresence>

            {method === 'google' && (
              <div className="mt-6">
                {GOOGLE_CLIENT_ID ? (
                  <div className="flex justify-center">
                    <div ref={googleBtnRef} />
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => setError('Google sign-in is being enabled for production — please use Email or Phone for now.')}
                    className="flex w-full items-center justify-center gap-3 rounded-full border border-[#D8D3C9] bg-white px-5 py-3 text-sm font-semibold text-ink-900 shadow-sm transition hover:border-brand-300 disabled:opacity-60 dark:border-white/15 dark:bg-white/5 dark:text-white"
                  >
                    <GoogleMark className="h-5 w-5" />
                    Continue with Google
                  </button>
                )}
                {googleNote && <p className="mt-3 text-center text-xs leading-relaxed text-[#7A8783]">{googleNote}</p>}
                <p className="mt-4 flex items-center justify-center gap-1.5 text-xs text-[#7A8783]">
                  <ShieldCheck className="h-3.5 w-3.5 text-brand-600" aria-hidden />
                  Secure sign-in — we never see your Google password.
                </p>
              </div>
            )}

            {method === 'email' && (
              <form onSubmit={submitEmail} className="mt-6 grid gap-3">
                {emailMode === 'register' && (
                  <div className="relative">
                    <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7A8783]" aria-hidden />
                    <input
                      required
                      autoComplete="name"
                      placeholder="Full name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="input-field pl-10"
                    />
                  </div>
                )}
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7A8783]" aria-hidden />
                  <input
                    required
                    type="email"
                    autoComplete="email"
                    inputMode="email"
                    placeholder="Email address"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="input-field pl-10"
                  />
                </div>
                <div className="relative">
                  <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7A8783]" aria-hidden />
                  <input
                    required
                    type="password"
                    autoComplete={emailMode === 'register' ? 'new-password' : 'current-password'}
                    placeholder={emailMode === 'register' ? 'Password (min. 8 characters)' : 'Password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="input-field pl-10"
                  />
                </div>
                <button type="submit" disabled={busy} className="btn-primary w-full justify-center disabled:opacity-60">
                  {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : null}
                  {emailMode === 'register' ? 'Create account' : 'Login'}
                </button>
                <p className="text-center text-sm text-[#7A8783]">
                  {emailMode === 'login' ? 'New to GiriCab? ' : 'Already have an account? '}
                  <button
                    type="button"
                    onClick={() => { setEmailMode(emailMode === 'login' ? 'register' : 'login'); setError(''); }}
                    className="font-semibold text-brand-700 hover:underline"
                  >
                    {emailMode === 'login' ? 'Create an account' : 'Sign in'}
                  </button>
                </p>
              </form>
            )}

            {method === 'phone' && (
              <div className="mt-6 grid gap-3">
                {!otpSent ? (
                  <>
                    <div className="relative">
                      <Phone className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7A8783]" aria-hidden />
                      <input
                        required
                        autoComplete="tel"
                        inputMode="tel"
                        placeholder="+91 mobile number"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        className="input-field pl-10"
                        onKeyDown={(e) => { if (e.key === 'Enter' && phone.trim().length >= 10) void sendOtp(); }}
                      />
                    </div>
                    <button
                      type="button"
                      disabled={busy || phone.trim().length < 10}
                      onClick={() => void sendOtp()}
                      className="btn-primary w-full justify-center disabled:opacity-60"
                    >
                      {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : null}
                      Send OTP
                    </button>
                    <p className="text-center text-xs text-[#7A8783]">We&apos;ll text a 6-digit code to your mobile.</p>
                  </>
                ) : (
                  <form onSubmit={verifyOtpNow} className="grid gap-3">
                    <p className="text-center text-sm text-[#5A6A66]">
                      Enter the OTP sent to <b className="text-ink-900">{phone}</b>
                    </p>
                    <input
                      required
                      autoFocus
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      placeholder="6-digit OTP"
                      maxLength={6}
                      value={otp}
                      onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                      className="input-field text-center text-lg tracking-[0.4em]"
                    />
                    <button type="submit" disabled={busy || otp.length < 6} className="btn-primary w-full justify-center disabled:opacity-60">
                      {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : null}
                      Verify &amp; login
                    </button>
                    <button
                      type="button"
                      onClick={() => { setOtpSent(false); setOtp(''); setError(''); }}
                      className="text-sm font-medium text-brand-700 hover:underline"
                    >
                      Use a different number
                    </button>
                  </form>
                )}
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
