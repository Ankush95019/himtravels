'use client';

import { useEffect, useMemo, useState } from 'react';
import { Ban, CheckCircle2, Search, Users, Wallet } from 'lucide-react';
import { api } from '@/lib/api';
import { formatPaise } from '@/lib/utils';
import { cn } from '@/lib/utils';

interface CustomerRow {
  id: string;
  name?: string;
  email?: string;
  phone?: string;
  role?: string;
  provider?: string;
  blocked?: boolean;
  createdAt?: string;
}

interface Stats { trips: number; spentPaise: number }

const digits = (v: string) => (v || '').replace(/\D/g, '').replace(/^91(?=\d{10}$)/, '');

export default function AdminCustomersPage() {
  const [customers, setCustomers] = useState<CustomerRow[]>([]);
  const [statsByPhone, setStatsByPhone] = useState<Record<string, Stats>>({});
  const [statsByEmail, setStatsByEmail] = useState<Record<string, Stats>>({});
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState('');
  const [search, setSearch] = useState('');
  const [confirmBlockId, setConfirmBlockId] = useState<string | null>(null);
  const [walletFor, setWalletFor] = useState<string | null>(null);
  const [walletAmount, setWalletAmount] = useState('');

  const load = async () => {
    try {
      const [cust, bookingsRes] = await Promise.all([
        api.adminCustomers(),
        api.listBookings().catch(() => ({ data: [] })),
      ]);
      setCustomers((cust?.data || []) as CustomerRow[]);
      const byPhone: Record<string, Stats> = {};
      const byEmail: Record<string, Stats> = {};
      for (const b of (bookingsRes?.data || []) as any[]) {
        const amount = b?.totalPaise ?? b?.quote?.snapshot?.totalPaise ?? 0;
        const phone = digits(b?.customer?.phone || '');
        const email = String(b?.customer?.email || '').toLowerCase();
        if (phone) {
          byPhone[phone] = byPhone[phone] || { trips: 0, spentPaise: 0 };
          byPhone[phone].trips += 1;
          byPhone[phone].spentPaise += amount;
        }
        if (email) {
          byEmail[email] = byEmail[email] || { trips: 0, spentPaise: 0 };
          byEmail[email].trips += 1;
          byEmail[email].spentPaise += amount;
        }
      }
      setStatsByPhone(byPhone);
      setStatsByEmail(byEmail);
    } catch {
      setMsg('API offline — customers will load when it is up.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { void load(); }, []);

  const statsFor = (c: CustomerRow): Stats => {
    const byP = statsByPhone[digits(c.phone || '')];
    const byE = c.email ? statsByEmail[c.email.toLowerCase()] : undefined;
    return {
      trips: Math.max(byP?.trips || 0, byE?.trips || 0),
      spentPaise: Math.max(byP?.spentPaise || 0, byE?.spentPaise || 0),
    };
  };

  const toggleBlocked = async (c: CustomerRow) => {
    try {
      const r = await api.setCustomerBlocked(c.id, !c.blocked);
      setCustomers((list) => list.map((x) => (x.id === c.id ? { ...x, ...(r?.data || {}) } : x)));
      setConfirmBlockId(null);
      setMsg(c.blocked ? `Customer unblocked.` : `Customer blocked — they can no longer sign in.`);
    } catch (err: any) {
      setMsg(err?.message || 'Update failed — admin login required.');
    }
  };

  const creditWallet = async (c: CustomerRow) => {
    const rupees = Number(walletAmount);
    if (!c.phone || !Number.isFinite(rupees) || rupees <= 0) {
      setMsg('Enter a wallet amount in ₹ for a phone-linked customer.');
      return;
    }
    try {
      await api.creditWallet({ phone: c.phone, amountPaise: Math.round(rupees * 100), reason: 'Admin goodwill credit' });
      setMsg(`${formatPaise(rupees * 100)} credited to ${c.phone} wallet.`);
      setWalletFor(null);
      setWalletAmount('');
    } catch (err: any) {
      setMsg(err?.message || 'Wallet credit failed — admin login required.');
    }
  };

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return customers;
    return customers.filter((c) =>
      `${c.name || ''} ${c.email || ''} ${c.phone || ''}`.toLowerCase().includes(q),
    );
  }, [customers, search]);

  const totalTrips = customers.reduce((a, c) => a + statsFor(c).trips, 0);

  return (
    <div className="grid gap-5">
      <div className="card card-3d p-5">
        <p className="flex items-center gap-2 font-display text-xl">
          <Users className="h-5 w-5 text-brand-600" /> Customers
        </p>
        <p className="mt-1 text-sm text-[#5A6A66]">
          Everyone who signed in with phone OTP, email, or Google — with their trip history.
          Block a customer to stop further sign-ins; credit their wallet for goodwill adjustments.
        </p>
        {msg ? <p className="mt-2 text-sm text-brand-700" role="status">{msg}</p> : null}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-[#7A8783]">
            {customers.length} registered · {totalTrips} bookings linked
          </p>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7A8783]" aria-hidden />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, email or phone…"
              className="input-field w-64 pl-9"
            />
          </div>
        </div>
      </div>

      <div className="card card-3d overflow-hidden">
        {loading ? (
          <div className="grid gap-2 p-5" aria-label="Loading customers">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-14 animate-pulse rounded-xl bg-sand-100 dark:bg-white/5" />
            ))}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="bg-sand-50/80 text-[11px] uppercase tracking-[0.12em] text-[#6B7C76] dark:bg-white/5">
                <tr>
                  <th className="px-5 py-3 font-semibold">Customer</th>
                  <th className="px-5 py-3 font-semibold">Via</th>
                  <th className="px-5 py-3 font-semibold">Trips</th>
                  <th className="px-5 py-3 font-semibold">Total spent</th>
                  <th className="px-5 py-3 font-semibold">Joined</th>
                  <th className="px-5 py-3 font-semibold">Status</th>
                  <th className="px-5 py-3 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECEAE5] dark:divide-white/5">
                {visible.map((c) => {
                  const st = statsFor(c);
                  const title = c.name || c.phone || c.email || 'Customer';
                  const sub = c.email && c.phone ? c.email : c.phone || c.email || '';
                  return (
                    <tr key={c.id} className={cn('transition-colors hover:bg-brand-50/40 dark:hover:bg-white/[0.03]', c.blocked && 'opacity-60')}>
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-3">
                          <span className="flex h-9 w-9 flex-none items-center justify-center rounded-full bg-gradient-to-br from-brand-500 to-brand-700 text-xs font-bold text-white">
                            {title.trim().charAt(0).toUpperCase()}
                          </span>
                          <div className="min-w-0">
                            <p className="max-w-48 truncate font-medium text-ink-950">{title}</p>
                            <p className="max-w-48 truncate text-xs text-[#7A8783]">{sub}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3">
                        <span className="rounded-full bg-brand-50 px-2.5 py-1 text-[11px] font-bold capitalize text-brand-700 dark:bg-brand-500/10">
                          {c.provider || 'phone'}
                        </span>
                      </td>
                      <td className="px-5 py-3 text-[#5A6A66]">{st.trips}</td>
                      <td className="px-5 py-3 font-medium text-ink-900">{formatPaise(st.spentPaise)}</td>
                      <td className="px-5 py-3 text-[#5A6A66]">
                        {c.createdAt ? new Date(c.createdAt).toLocaleDateString('en-IN') : '—'}
                      </td>
                      <td className="px-5 py-3">
                        {c.blocked ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2.5 py-1 text-[11px] font-bold text-red-600 dark:bg-red-500/10">
                            <Ban className="h-3 w-3" aria-hidden /> Blocked
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700 dark:bg-emerald-500/10">
                            <CheckCircle2 className="h-3 w-3" aria-hidden /> Active
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-3">
                        <div className="flex flex-wrap items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => { setWalletFor(walletFor === c.id ? null : c.id); setWalletAmount(''); }}
                            className="btn-secondary !px-3 !py-1.5 text-xs"
                          >
                            <Wallet className="h-3.5 w-3.5" /> Wallet
                          </button>
                          {confirmBlockId === c.id ? (
                            <span className="flex items-center gap-1.5">
                              <button type="button" onClick={() => void toggleBlocked(c)} className="rounded-full bg-red-600 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-red-700">
                                Confirm {c.blocked ? 'unblock' : 'block'}
                              </button>
                              <button type="button" onClick={() => setConfirmBlockId(null)} className="btn-secondary !px-3 !py-1.5 text-xs">Keep</button>
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmBlockId(c.id)}
                              className={cn(
                                'rounded-full px-3 py-1.5 text-xs font-bold transition',
                                c.blocked
                                  ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                                  : 'bg-red-50 text-red-600 ring-1 ring-inset ring-red-200 hover:bg-red-100 dark:bg-red-500/10 dark:ring-red-500/30',
                              )}
                            >
                              {c.blocked ? 'Unblock' : 'Block'}
                            </button>
                          )}
                        </div>
                        {walletFor === c.id && (
                          <div className="mt-2 flex items-center justify-end gap-2">
                            <input
                              type="number"
                              min="1"
                              placeholder="₹ amount"
                              value={walletAmount}
                              onChange={(e) => setWalletAmount(e.target.value)}
                              className="input-field w-28 !py-1.5 text-xs"
                              inputMode="numeric"
                            />
                            <button type="button" onClick={() => void creditWallet(c)} className="rounded-full bg-brand-600 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-brand-700">
                              Credit
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
                {visible.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-5 py-10 text-center text-sm text-[#7A8783]">
                      {customers.length === 0
                        ? 'No customers yet — they appear here after their first sign-in.'
                        : 'No customers match your search.'}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
