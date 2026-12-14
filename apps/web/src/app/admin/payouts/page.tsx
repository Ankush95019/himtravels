'use client';
import { useEffect, useState } from 'react';
import { IndianRupee } from 'lucide-react';
import { api } from '@/lib/api';
import { formatPaise } from '@/lib/utils';

export default function AdminPayouts() {
  const [rows, setRows] = useState<any[]>([]);
  const [msg, setMsg] = useState('');
  useEffect(() => { api.payouts().then((r) => setRows(r?.data || [])).catch(() => setMsg('API offline or admin session expired.')); }, []);
  const total = rows.reduce((a, r) => a + (r.payoutPaise || 0), 0);
  return (
    <div className="card p-5 overflow-x-auto">
      <p className="flex items-center gap-2 font-display text-xl"><IndianRupee className="h-5 w-5 text-brand-600" /> Driver payouts (weekly, Tuesday)</p>
      <p className="mt-1 text-sm text-[#5A6A66]">Transparent 12% commission placeholder — Finance approves batches; RazorpayX/bank disbursal is the production rail (keys required).</p>
      {msg ? <p className="mt-2 text-sm text-red-700">{msg}</p> : null}
      <table className="mt-4 w-full min-w-[640px] text-left text-sm"><thead><tr className="border-b text-[#7A8783]"><th className="py-2">Driver</th><th>Trips</th><th>Gross</th><th>Commission</th><th>Payout</th><th>Status</th></tr></thead>
      <tbody>{rows.map((r: any) => (<tr key={r.driverId} className="border-b border-[#F4EFE6]"><td className="py-2 font-medium">{r.driverName}</td><td>{r.trips}</td><td>{formatPaise(r.grossPaise)}</td><td>{r.commissionPct}%</td><td className="font-semibold">{formatPaise(r.payoutPaise)}</td><td>{r.status}</td></tr>))}</tbody></table>
      {rows.length ? <p className="mt-3 text-sm">Batch total payable: <b>{formatPaise(total)}</b> • next payout {rows[0]?.nextPayout}</p> : null}
    </div>
  );
}
