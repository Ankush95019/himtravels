'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { AlertCircle, BookOpenCheck, Car, KeyRound, Loader2, LogOut, Mail, Pencil, Phone, ShieldCheck, User } from 'lucide-react';
import { api } from '@/lib/api';
import { clearCustomerSession, getCustomerSession, openAuthModal, setCustomerSession, subscribeCustomerSession } from '@/lib/customer-session';
import { toast } from '@/lib/toast';
import { cn, formatPaise } from '@/lib/utils';
import { getLocationById } from '@/lib/data';
import { formatDateTime } from '@/lib/utils';

export default function AccountPage() {
  const [session, setSession] = useState(() => getCustomerSession());
  const [profile, setProfile] = useState<any>(null);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState(false);
  const [currentPw, setCurrentPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [changingPw, setChangingPw] = useState(false);
  const [bookings, setBookings] = useState<any[]>([]);
  const [loaded, setLoaded] = useState(false);

  const applyUser = useCallback((user: any) => {
    setProfile(user);
    setName(user?.name || '');
    setEmail(user?.email || '');
    const token = getCustomerSession()?.token;
    if (token) setCustomerSession({ token, user });
  }, []);

  const refresh = useCallback(async () => {
    const s = getCustomerSession();
    setSession(s);
    if (!s?.token) { setLoaded(true); return; }
    try {
      const me = await api.me();
      const meUser = me?.data ?? me?.user;
      if (meUser) applyUser(meUser);
    } catch { /* keep local snapshot */ }
    try {
      const mine = await api.myBookings();
      setBookings(Array.isArray(mine?.data) ? mine.data : []);
    } catch { /* section stays empty */ }
    setLoaded(true);
  }, [applyUser]);

  useEffect(() => {
    void refresh();
    return subscribeCustomerSession(() => void refresh());
  }, [refresh]);

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await api.updateMe({
        ...(name.trim() !== (profile?.name || '') ? { name: name.trim() } : {}),
        ...(email.trim().toLowerCase() !== String(profile?.email || '').toLowerCase() ? { email: email.trim().toLowerCase() } : {}),
      });
      const updated = res?.data ?? res?.user;
      if (updated) applyUser(updated);
      setEditing(false);
      toast('Profile updated.');
    } catch (err: any) {
      toast(err?.message || 'Could not update your profile.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const savePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPw.length < 8) { toast('New password must be at least 8 characters.', 'error'); return; }
    setChangingPw(true);
    try {
      await api.changePassword({ currentPassword: currentPw, newPassword: newPw });
      setCurrentPw(''); setNewPw('');
      toast('Password changed successfully.');
    } catch (err: any) {
      toast(err?.message || 'Could not change your password.', 'error');
    } finally {
      setChangingPw(false);
    }
  };

  const logout = () => {
    clearCustomerSession();
    toast('You have been logged out. See you soon!', 'info');
    setSession(null);
    setProfile(null);
  };

  if (!loaded) {
    return (
      <main className="mx-auto w-full max-w-3xl px-4 pb-24 pt-32 sm:px-6">
        <div className="card p-8"><Loader2 className="h-6 w-6 animate-spin text-brand-600" aria-hidden /></div>
      </main>
    );
  }

  if (!session?.token) {
    return (
      <main className="mx-auto w-full max-w-3xl px-4 pb-24 pt-32 sm:px-6">
        <motion.section initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="card card-3d p-8 text-center sm:p-12">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-3xl bg-gradient-to-br from-brand-600 to-brand-700 text-white shadow-lg shadow-brand-600/25">
            <User className="h-8 w-8" aria-hidden />
          </div>
          <h1 className="mt-6 font-display text-3xl font-semibold text-ink-950">Your account</h1>
          <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-[#5A6A66]">
            Login to manage your profile, passwords and bookings. Your account only ever shows <b>your own</b> trips and details.
          </p>
          <button type="button" onClick={openAuthModal} className="btn-primary mt-7 inline-flex items-center gap-2">
            <KeyRound className="h-4 w-4" aria-hidden /> Login / Sign up
          </button>
          <p className="mt-5 text-xs text-[#7A8783]">No account yet? Sign up is free and takes under a minute.</p>
        </motion.section>
      </main>
    );
  }

  const displayName = profile?.name || session?.user?.name || 'Traveller';
  const displayEmail = profile?.email || session?.user?.email || '';
  const displayPhone = profile?.phone || session?.user?.phone || '';

  return (
    <main className="mx-auto w-full max-w-5xl px-4 pb-24 pt-32 sm:px-6">
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45 }}>
        {/* Identity header */}
        <section className="card card-3d overflow-hidden">
          <div className="relative bg-gradient-to-br from-brand-700 via-brand-600 to-brand-800 px-6 py-8 text-white sm:px-8">
            <div className="flex flex-col items-start justify-between gap-5 sm:flex-row sm:items-center">
              <div className="flex items-center gap-4">
                <span className="flex h-16 w-16 items-center justify-center rounded-3xl bg-white/15 text-2xl font-bold ring-1 ring-white/25 backdrop-blur" aria-hidden>
                  {displayName.trim().charAt(0).toUpperCase()}
                </span>
                <div>
                  <h1 className="font-display text-2xl font-semibold sm:text-3xl">{displayName}</h1>
                  <p className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-brand-50/90">
                    {displayEmail && <span className="inline-flex items-center gap-1.5"><Mail className="h-3.5 w-3.5" />{displayEmail}</span>}
                    {displayPhone && <span className="inline-flex items-center gap-1.5"><Phone className="h-3.5 w-3.5" />+{displayPhone}</span>}
                  </p>
                </div>
              </div>
              <button type="button" onClick={logout} className="inline-flex items-center gap-2 rounded-xl bg-white/10 px-4 py-2.5 text-sm font-semibold ring-1 ring-white/25 transition hover:bg-white/20">
                <LogOut className="h-4 w-4" aria-hidden /> Logout
              </button>
            </div>
          </div>

          <div className="p-6 sm:p-8">
            {!editing ? (
              <div>
                <div className="grid gap-4 sm:grid-cols-3">
                  <div className="rounded-2xl bg-sand-100 p-4 dark:bg-white/[0.04]">
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#7A8783]">Name</p>
                    <p className="mt-1.5 font-semibold text-ink-950">{profile?.name || '—'}</p>
                  </div>
                  <div className="rounded-2xl bg-sand-100 p-4 dark:bg-white/[0.04]">
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#7A8783]">Email</p>
                    <p className="mt-1.5 break-all font-semibold text-ink-950">{profile?.email || 'Not added yet'}</p>
                  </div>
                  <div className="rounded-2xl bg-sand-100 p-4 dark:bg-white/[0.04]">
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#7A8783]">Phone</p>
                    <p className="mt-1.5 font-semibold text-ink-950">{profile?.phone ? `+${String(profile.phone).replace(/^91/, '')}` : '—'}</p>
                  </div>
                </div>
                <button type="button" onClick={() => setEditing(true)} className="btn-secondary mt-5 inline-flex items-center gap-2 py-2.5">
                  <Pencil className="h-4 w-4" aria-hidden /> Edit details
                </button>
              </div>
            ) : (
              <form onSubmit={saveProfile} className="grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="text-sm font-medium text-ink-900">Full name</span>
                  <input value={name} onChange={(e) => setName(e.target.value)} required minLength={2} autoComplete="name" className="input mt-1.5" placeholder="e.g. Aarav Sharma" />
                </label>
                <label className="block">
                  <span className="text-sm font-medium text-ink-900">Email</span>
                  <input value={email} onChange={(e) => setEmail(e.target.value)} type="email" autoComplete="email" className="input mt-1.5" placeholder="you@example.com" />
                </label>
                <p className="text-xs leading-relaxed text-[#7A8783] sm:col-span-2">
                  Your phone number is your login ID for OTP/GiriCab trips and stays unchanged. Use a new email only if you own it — it becomes your email-login address.
                </p>
                <div className="flex flex-wrap gap-3 sm:col-span-2">
                  <button type="submit" disabled={saving} className="btn-primary inline-flex items-center gap-2 py-2.5 disabled:opacity-60">
                    {saving ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <ShieldCheck className="h-4 w-4" aria-hidden />}
                    {saving ? 'Saving…' : 'Save changes'}
                  </button>
                  <button type="button" onClick={() => { setEditing(false); setName(profile?.name || ''); setEmail(profile?.email || ''); }} className="btn-secondary py-2.5">Cancel</button>
                </div>
              </form>
            )}
          </div>
        </section>

        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          {/* Password */}
          <section className="card card-3d p-6 sm:p-7">
            <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-ink-950">
              <KeyRound className="h-5 w-5 text-brand-600" aria-hidden /> Change password
            </h2>
            {profile?.hasPassword ? (
              <form onSubmit={savePassword} className="mt-5 space-y-4">
                <label className="block">
                  <span className="text-sm font-medium text-ink-900">Current password</span>
                  <input value={currentPw} onChange={(e) => setCurrentPw(e.target.value)} type="password" required autoComplete="current-password" className="input mt-1.5" />
                </label>
                <label className="block">
                  <span className="text-sm font-medium text-ink-900">New password</span>
                  <input value={newPw} onChange={(e) => setNewPw(e.target.value)} type="password" required minLength={8} autoComplete="new-password" className="input mt-1.5" placeholder="At least 8 characters" />
                </label>
                <button type="submit" disabled={changingPw} className="btn-primary inline-flex items-center gap-2 py-2.5 disabled:opacity-60">
                  {changingPw && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
                  {changingPw ? 'Changing…' : 'Change password'}
                </button>
              </form>
            ) : (
              <p className="mt-4 flex items-start gap-2.5 rounded-2xl bg-sand-100 p-4 text-sm leading-relaxed text-[#5A6A66] dark:bg-white/[0.04]">
                <AlertCircle className="mt-0.5 h-4 w-4 flex-none text-saffron-600" aria-hidden />
                <span>
                  You signed in with OTP/Google, so there is no password yet. To set one, logout and create an account with <b>Email + password</b> using this same email — or keep using OTP/Google login, it works the same.
                </span>
              </p>
            )}
          </section>

          {/* Recent bookings */}
          <section className="card card-3d p-6 sm:p-7">
            <div className="flex items-center justify-between gap-3">
              <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-ink-950">
                <BookOpenCheck className="h-5 w-5 text-brand-600" aria-hidden /> Recent bookings
              </h2>
              <Link href="/my-bookings" className="text-sm font-semibold text-brand-700 hover:underline">View all</Link>
            </div>
            {bookings.length === 0 ? (
              <div className="mt-6 rounded-2xl bg-sand-100 p-6 text-center dark:bg-white/[0.04]">
                <Car className="mx-auto h-8 w-8 text-[#9AA8A3]" aria-hidden />
                <p className="mt-3 text-sm text-[#5A6A66]">No bookings on your account yet.</p>
                <Link href="/book" className="btn-primary mt-4 inline-flex py-2.5">Book a cab</Link>
              </div>
            ) : (
              <ul className="mt-5 space-y-3">
                {bookings.slice(0, 4).map((b: any) => (
                  <li key={b.id} className={cn('flex items-center justify-between gap-3 rounded-2xl border border-[#ECEAE5] px-4 py-3 dark:border-white/10')}>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-ink-950">
                        {getLocationById(b.fromId)?.name || b.fromId} → {getLocationById(b.toId)?.name || b.toId}
                      </p>
                      <p className="mt-0.5 text-xs text-[#7A8783]">{b.bookingNumber} · {String(b.status || '').replace(/_/g, ' ')} · {b.createdAt ? formatDateTime(b.createdAt) : ''}</p>
                    </div>
                    <span className="flex-none text-sm font-semibold text-ink-950">{formatPaise(b.totalPaise ?? b.quote?.snapshot?.totalPaise ?? 0)}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <p className="mt-6 flex items-start gap-2 text-xs leading-relaxed text-[#7A8783]">
          <ShieldCheck className="mt-0.5 h-4 w-4 flex-none text-brand-600" aria-hidden />
          <span>Privacy note: this page can only see and change <b>your own</b> profile and bookings. Driver details, fares, routes and other customers are managed by the GiriCab team and never exposed here.</span>
        </p>
      </motion.div>
    </main>
  );
}
