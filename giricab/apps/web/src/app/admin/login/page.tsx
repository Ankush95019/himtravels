'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Shield, Phone, KeyRound, ArrowRight, Mountain } from 'lucide-react';
import { api } from '@/lib/api';
import { setAdminSession } from '@/lib/admin-auth';

export default function AdminLoginPage() {
  const router = useRouter();
  const [phone, setPhone] = useState('+919800000000');
  const [otp, setOtp] = useState('');
  const [step, setStep] = useState<'phone' | 'otp'>('phone');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const requestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setMessage(null);
    try {
      const res = await api.requestOtp({ phone, purpose: 'LOGIN' });
      setMessage(res.devHint || `OTP sent to ${res.phone}.`);
      setStep('otp');
    } catch (err: any) {
      setError(err?.message || 'Failed to send OTP.');
    } finally {
      setLoading(false);
    }
  };

  const verify = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await api.verifyOtp({ phone, otp, purpose: 'LOGIN' });
      if (!res?.accessToken || !res?.user) throw new Error('Login failed.');
      if (!['ADMIN', 'OPS'].includes(res.user.role)) {
        setError('This account is not an admin/ops account. Use a configured admin phone number.');
        setLoading(false);
        return;
      }
      setAdminSession({ accessToken: res.accessToken, user: res.user });
      router.push('/admin');
    } catch (err: any) {
      setError(err?.message || 'Invalid OTP.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative overflow-hidden">
      <div className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute -top-24 left-1/2 h-72 w-72 -translate-x-1/2 rounded-full bg-brand-200/40 blur-3xl" />
        <div className="absolute bottom-0 right-0 h-64 w-64 rounded-full bg-saffron-100/70 blur-3xl" />
        <div className="absolute inset-0 grain opacity-[0.18]" />
      </div>
      <div className="container-page flex min-h-[calc(100vh-140px)] items-center justify-center py-12">
        <div className="w-full max-w-md">
          <div className="mb-6 text-center">
            <div className="mx-auto inline-flex items-center gap-2 rounded-full border border-brand-100 bg-white/80 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-brand-800 shadow-sm backdrop-blur">
              <Shield className="h-3.5 w-3.5 text-saffron-500" />
              Secure ops access
            </div>
          </div>
          <div className="card-glass border-[#E3DDD2] bg-white/85 p-6 shadow-[0_20px_60px_rgba(22,34,29,0.10)] backdrop-blur sm:p-8">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-700 to-brand-900 text-white shadow-[0_10px_24px_rgba(31,77,61,0.28)]">
                <Mountain className="h-5 w-5" />
              </div>
              <div>
                <p className="font-display text-2xl font-semibold tracking-tight text-brand-900">GiriCab <span className="text-saffron-500">Ops</span></p>
                <p className="text-xs text-[#6B7C76]">Admin sign-in</p>
              </div>
            </div>

            <div className="mt-6 rounded-2xl bg-brand-50/80 border border-brand-100 p-4 text-xs leading-5 text-brand-800">
              <div className="flex gap-2.5">
                <Shield className="h-4 w-4 flex-none mt-0.5" />
                <p><span className="font-semibold">Demo mode:</span> use the default admin number and OTP <span className="font-mono font-semibold">123456</span> (dev master OTP). In production this uses MSG91 OTP + RBAC.</p>
              </div>
            </div>

          {step === 'phone' ? (
            <form onSubmit={requestOtp} className="mt-6 space-y-4">
              <div>
                <label className="label-text" htmlFor="phone">Admin phone number</label>
                <div className="relative">
                  <Phone className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7A8783]" />
                  <input id="phone" className="input-field pl-10" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+91 98000 00000" />
                </div>
              </div>
              {error && <p className="text-sm text-red-600">{error}</p>}
              <button type="submit" disabled={loading} className="btn-primary w-full">
                {loading ? 'Sending OTP...' : 'Send OTP'} <ArrowRight className="h-4 w-4" />
              </button>
            </form>
          ) : (
            <form onSubmit={verify} className="mt-6 space-y-4">
              <div>
                <label className="label-text" htmlFor="otp">Enter OTP</label>
                <div className="relative">
                  <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7A8783]" />
                  <input id="otp" className="input-field pl-10 tracking-[0.3em]" value={otp} onChange={(e) => setOtp(e.target.value)} placeholder="123456" inputMode="numeric" />
                </div>
                <p className="mt-2 text-xs text-[#6B7C76]">OTP sent to <span className="font-medium text-ink-900">{phone}</span>. {message}</p>
              </div>
              {error && <p className="text-sm text-red-600">{error}</p>}
              <button type="submit" disabled={loading} className="btn-primary w-full">
                {loading ? 'Verifying...' : 'Sign in to admin'} <ArrowRight className="h-4 w-4" />
              </button>
              <button type="button" onClick={() => { setStep('phone'); setOtp(''); setError(null); }} className="w-full text-sm text-brand-700 hover:underline">
                Use a different number
              </button>
            </form>
          )}
        </div>
        <p className="mt-4 text-center text-xs text-[#7A8783]">Only configured admin/ops numbers can access this panel.</p>
      </div>
    </div>
    </div>
  );
}
