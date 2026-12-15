'use client';
import { useEffect, useState } from 'react';
import { Gift, RefreshCw, Users, CheckCircle2, Wallet } from 'lucide-react';
import { api } from '@/lib/api';
import { formatPaise } from '@/lib/utils';

export default function AdminReferrals() {
  const [data, setData] = useState<any>(null);
  const [msg, setMsg] = useState('');
  const [loading, setLoading] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const r: any = await api.listReferrals();
      setData(r?.data ?? r);
      setMsg('');
    } catch (err: any) {
      setMsg(err?.message || 'Could not load referrals (admin login required).');
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { void load(); }, []);

  const items: any[] = data?.items || [];

  return (
    <div className="grid gap-5">
      <div className="card p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="flex items-center gap-2 font-display text-xl"><Gift className="h-5 w-5 text-brand-600" /> Referral programme</p>
          <button onClick={() => void load()} className="inline-flex items-center gap-2 rounded-xl border border-[#D8D3C9] bg-white px-3 py-2 text-sm font-medium text-[#5A6A66] transition hover:bg-brand-50">
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} /> Refresh
          </button>
        </div>
        <p className="mt-1 text-sm text-[#5A6A66]">
          ₹250 wallet credit to both sides when an invited customer completes their first trip.
          Settlement is automatic on trip completion and fires exactly once per friend.
        </p>
        {msg ? <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{msg}</p> : null}
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="card p-5">
          <p className="flex items-center gap-2 text-sm font-medium text-[#5A6A66]"><Gift className="h-4 w-4 text-brand-600" /> Codes issued</p>
          <p className="mt-2 font-display text-2xl font-semibold">{data?.codesIssued ?? 0}</p>
          <p className="mt-1 text-xs text-[#7A8783]">Customers who generated a code</p>
        </div>
        <div className="card p-5">
          <p className="flex items-center gap-2 text-sm font-medium text-[#5A6A66]"><Users className="h-4 w-4 text-brand-600" /> Attributions</p>
          <p className="mt-2 font-display text-2xl font-semibold">{data?.attributions ?? 0}</p>
          <p className="mt-1 text-xs text-[#7A8783]">Friends who joined with a code</p>
        </div>
        <div className="card p-5">
          <p className="flex items-center gap-2 text-sm font-medium text-[#5A6A66]"><CheckCircle2 className="h-4 w-4 text-brand-600" /> Settled</p>
          <p className="mt-2 font-display text-2xl font-semibold">{data?.settled ?? 0}</p>
          <p className="mt-1 text-xs text-[#7A8783]">First trips completed &amp; rewarded</p>
        </div>
        <div className="card p-5">
          <p className="flex items-center gap-2 text-sm font-medium text-[#5A6A66]"><Wallet className="h-4 w-4 text-brand-600" /> Rewards paid</p>
          <p className="mt-2 font-display text-2xl font-semibold">{formatPaise(data?.rewardsPaidPaise || 0)}</p>
          <p className="mt-1 text-xs text-[#7A8783]">Both sides combined (₹250 × 2 per settle)</p>
        </div>
      </div>

      <div className="card p-5">
        <p className="font-display text-lg">Attributions</p>
        {items.length === 0 ? (
          <p className="mt-2 text-sm text-[#7A8783]">No referrals yet. Share counts appear here the moment a friend applies a code.</p>
        ) : (
          <div className="mt-3 overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="text-xs uppercase tracking-wide text-[#7A8783]">
                <tr>
                  <th className="py-2 pr-4 font-semibold">Inviter</th>
                  <th className="py-2 pr-4 font-semibold">Code</th>
                  <th className="py-2 pr-4 font-semibold">Invited</th>
                  <th className="py-2 pr-4 font-semibold">Joined</th>
                  <th className="py-2 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECEAE5]">
                {items.map((a: any) => (
                  <tr key={a.invitedPhone} className="text-[#3E4F49]">
                    <td className="py-2.5 pr-4 font-medium">{a.inviterPhone}</td>
                    <td className="py-2.5 pr-4 font-semibold tracking-wider">{a.code}</td>
                    <td className="py-2.5 pr-4">{a.invitedPhone}</td>
                    <td className="py-2.5 pr-4 text-[#7A8783]">{a.createdAt ? new Date(a.createdAt).toLocaleDateString('en-IN') : '—'}</td>
                    <td className="py-2.5">
                      {a.settledBookingId ? (
                        <span className="rounded-full bg-brand-700 px-2 py-0.5 text-[11px] font-bold text-white">SETTLED {formatPaise(25000)} ×2</span>
                      ) : (
                        <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-800">AWAITING FIRST TRIP</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
