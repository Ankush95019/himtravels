'use client';
import { useState } from 'react';
import { Gift, MessageCircle, Copy, CheckCircle2, Users, Wallet, Clock3 } from 'lucide-react';
import { api } from '@/lib/api';
import { formatPaise } from '@/lib/utils';

export default function ReferPage() {
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [shareText, setShareText] = useState('');
  const [stats, setStats] = useState<any>(null);
  const [walletPaise, setWalletPaise] = useState<number | null>(null);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);

  const [joinPhone, setJoinPhone] = useState('');
  const [joinCode, setJoinCode] = useState('');

  const loadMine = async (ph: string) => {
    try {
      const r: any = await api.getReferralStats(ph);
      if (r?.data) { setStats(r.data); setCode(r.data.code || ''); }
    } catch { /* stats optional */ }
    try {
      const w: any = await api.getWallet(ph);
      if (w?.data) setWalletPaise(w.data.balancePaise ?? 0);
    } catch { /* wallet optional */ }
  };

  const getCode = async () => {
    setBusy(true); setMsg('');
    try {
      const r: any = await api.getReferralCode(phone.trim());
      const d = r?.data;
      if (d?.code) {
        setCode(d.code);
        setShareText(d.shareText || '');
        setMsg('Your code is ready — share it with friends heading to the hills.');
        await loadMine(phone.trim());
      }
    } catch (e: any) {
      setMsg(e?.message || 'Could not generate a code — check the phone number.');
    } finally { setBusy(false); }
  };

  const apply = async () => {
    setBusy(true); setMsg('');
    try {
      await api.applyReferral(joinPhone.trim(), joinCode.trim());
      setMsg('Code applied ✓ — complete your first trip and ₹250 wallet credit lands automatically.');
    } catch (e: any) {
      setMsg(e?.message || 'Could not apply this code.');
    } finally { setBusy(false); }
  };

  const copyCode = async () => {
    try { await navigator.clipboard.writeText(shareText || code); setMsg('Copied to clipboard.'); }
    catch { setMsg('Copy failed — long-press the text to copy.'); }
  };

  const waShare = `https://wa.me/?text=${encodeURIComponent(shareText || code)}`;

  return (
    <div className="container-page max-w-3xl py-12">
      <span className="eyebrow"><Gift className="mr-1.5 inline h-3.5 w-3.5" />Refer &amp; earn</span>
      <h1 className="mt-4 font-display text-3xl font-semibold tracking-tight text-ink-950 sm:text-4xl">
        Hills are better with friends. <span className="text-brand-600">You both earn ₹250.</span>
      </h1>
      <p className="mt-4 text-base leading-7 text-[#5A6A66]">
        Share your personal GiriCab code. When a friend joins with it and completes their first trip,
        you <b>and</b> they each get <b>₹250 wallet credit</b> — automatically, no coupon juggling.
        One reward per friend, paid on trip completion.
      </p>
      {msg ? <p className="mt-4 rounded-xl bg-brand-50 px-4 py-3 text-sm text-brand-800">{msg}</p> : null}

      <div className="card card-3d mt-8 grid gap-6 p-6">
        <div>
          <h2 className="font-display text-xl">1 · Get your code</h2>
          <div className="mt-3 flex flex-wrap gap-2">
            <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+91 mobile number" className="input-field max-w-xs flex-1" inputMode="tel" />
            <button onClick={() => void getCode()} disabled={busy || phone.trim().length < 10} className="btn-primary disabled:opacity-50">
              <Gift className="h-4 w-4" /> Get my code
            </button>
          </div>
          {code ? (
            <div className="mt-4 rounded-2xl bg-brand-50 p-4">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brand-700">Your code</p>
              <p className="mt-1 font-display text-3xl font-bold tracking-widest text-brand-800">{code}</p>
              {shareText ? <p className="mt-2 text-sm text-[#3E4F49]">{shareText}</p> : null}
              <div className="mt-3 flex flex-wrap gap-2">
                <button onClick={() => void copyCode()} className="btn-secondary"><Copy className="h-4 w-4" /> Copy invite</button>
                <a href={waShare} target="_blank" rel="noreferrer" className="btn-secondary"><MessageCircle className="h-4 w-4" /> Share on WhatsApp</a>
              </div>
            </div>
          ) : null}
        </div>

        {stats ? (
          <div className="border-t border-[#ECEAE5] pt-5">
            <h2 className="font-display text-xl">Your rewards</h2>
            <div className="mt-3 grid gap-3 sm:grid-cols-4">
              <div className="rounded-xl bg-sand-50 p-3.5 text-center">
                <Users className="mx-auto h-5 w-5 text-brand-600" />
                <p className="mt-1 font-display text-xl font-bold">{stats.invitedCount}</p>
                <p className="text-xs text-[#7A8783]">Friends joined</p>
              </div>
              <div className="rounded-xl bg-sand-50 p-3.5 text-center">
                <CheckCircle2 className="mx-auto h-5 w-5 text-brand-600" />
                <p className="mt-1 font-display text-xl font-bold">{stats.settledCount}</p>
                <p className="text-xs text-[#7A8783]">Rewards paid</p>
              </div>
              <div className="rounded-xl bg-sand-50 p-3.5 text-center">
                <Clock3 className="mx-auto h-5 w-5 text-brand-600" />
                <p className="mt-1 font-display text-xl font-bold">{stats.pendingCount}</p>
                <p className="text-xs text-[#7A8783]">Awaiting first trip</p>
              </div>
              <div className="rounded-xl bg-sand-50 p-3.5 text-center">
                <Wallet className="mx-auto h-5 w-5 text-brand-600" />
                <p className="mt-1 font-display text-xl font-bold">{formatPaise(stats.earnedPaise || 0)}</p>
                <p className="text-xs text-[#7A8783]">You earned{walletPaise !== null ? ` • wallet ${formatPaise(walletPaise)}` : ''}</p>
              </div>
            </div>
          </div>
        ) : null}

        <div className="border-t border-[#ECEAE5] pt-5">
          <h2 className="font-display text-xl">2 · Joining with a friend&apos;s code?</h2>
          <p className="mt-1 text-sm text-[#5A6A66]">Enter your number and their code before your first trip — ₹250 lands in your wallet when the trip completes.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <input value={joinPhone} onChange={(e) => setJoinPhone(e.target.value)} placeholder="Your mobile number" className="input-field max-w-[220px] flex-1" inputMode="tel" />
            <input value={joinCode} onChange={(e) => setJoinCode(e.target.value.toUpperCase())} placeholder="Friend’s code (GC…)" className="input-field max-w-[180px] flex-1" />
            <button onClick={() => void apply()} disabled={busy || joinPhone.trim().length < 10 || joinCode.trim().length < 4} className="btn-primary disabled:opacity-50">
              Apply code
            </button>
          </div>
        </div>
      </div>

      <p className="mt-4 text-xs text-[#7A8783]">
        Fair-play rules: one attribution per number, no self-referrals, reward only after a completed trip.
        Wallet credit applies to future GiriCab bookings.
      </p>
    </div>
  );
}
