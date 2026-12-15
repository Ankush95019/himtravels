'use client';
import { useEffect, useState } from 'react';
import { ShieldCheck, RefreshCw, CheckCircle2, XCircle, BadgeCheck } from 'lucide-react';
import { api } from '@/lib/api';

const KYC_LABELS: Record<string, string> = {
  DRIVING_LICENCE: 'Driving licence',
  RC_BOOK: 'Vehicle RC book',
  PERMIT: 'Commercial permit',
  INSURANCE: 'Vehicle insurance',
  PUC: 'PUC certificate',
  POLICE_VERIFICATION: 'Police verification',
};
const DOC_TYPES = Object.keys(KYC_LABELS);

const pill = (st: string) =>
  st === 'VERIFIED' ? 'bg-brand-700 text-white' : st === 'REJECTED' ? 'bg-red-600 text-white' : st === 'PENDING' ? 'bg-amber-100 text-amber-800' : 'bg-sand-100 text-[#7A8783]';

function emptyKyc(driverId: string) {
  return {
    driverId,
    checklist: DOC_TYPES.map((docType) => ({ docType, displayStatus: 'NOT_SUBMITTED' })),
    verifiedCount: 0, pendingCount: 0, rejectedCount: 0, missingCount: 6,
    completionPct: 0, expiredDocs: [] as string[], expiringSoon: [] as string[], canGoLive: false,
  };
}

export default function AdminDriverKyc() {
  const [drivers, setDrivers] = useState<any[]>([]);
  const [kycById, setKycById] = useState<Record<string, any>>({});
  const [selectedId, setSelectedId] = useState('');
  const [note, setNote] = useState('');
  const [msg, setMsg] = useState('');
  const [loading, setLoading] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const [dRes, kRes]: any[] = await Promise.all([api.listDrivers().catch(() => null), api.listDriverKyc().catch(() => null)]);
      const dlist = Array.isArray(dRes?.data) ? dRes.data : [];
      setDrivers(dlist);
      const map: Record<string, any> = {};
      for (const k of Array.isArray(kRes?.data) ? kRes.data : []) map[k.driverId] = k;
      setKycById(map);
      if (!selectedId && dlist.length) setSelectedId(dlist[0].id);
      setMsg(kRes ? '' : 'Could not load KYC queue (admin login required).');
    } catch (err: any) {
      setMsg(err?.message || 'Could not load KYC queue (admin login required).');
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { void load(); }, []);

  const selected = drivers.find((d) => d.id === selectedId);
  const selKyc = selectedId ? kycById[selectedId] || emptyKyc(selectedId) : null;

  const review = async (docType: string, status: 'VERIFIED' | 'REJECTED') => {
    try {
      const r: any = await api.reviewDriverKyc(selectedId, docType, { status, note: note || undefined });
      if (r?.data) setKycById((m) => ({ ...m, [selectedId]: r.data }));
      setMsg(`${KYC_LABELS[docType]} marked ${status}${note ? ` — “${note}”` : ''}. Driver notified via PWA status.`);
      setNote('');
    } catch (err: any) {
      setMsg(err?.message || 'Review failed — document may not be submitted yet.');
    }
  };

  const pendingTotal = Object.values(kycById).reduce((a: number, k: any) => a + (k.pendingCount || 0), 0);

  return (
    <div className="grid gap-5">
      <div className="card p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="flex items-center gap-2 font-display text-xl"><ShieldCheck className="h-5 w-5 text-brand-600" /> Driver KYC verification</p>
          <button onClick={() => void load()} className="inline-flex items-center gap-2 rounded-xl border border-[#D8D3C9] bg-white px-3 py-2 text-sm font-medium text-[#5A6A66] transition hover:bg-brand-50">
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} /> Refresh
          </button>
        </div>
        <p className="mt-1 text-sm text-[#5A6A66]">
          Six documents make a driver eligible: driving licence, RC book, commercial permit, insurance, PUC and police verification.
          A driver is <b>cleared to go live</b> only when all six are verified and none is expired. <b>{pendingTotal}</b> documents are awaiting review.
        </p>
        {msg ? <p className="mt-3 rounded-lg bg-brand-50 px-3 py-2 text-sm text-brand-800">{msg}</p> : null}
      </div>

      <div className="grid gap-5 lg:grid-cols-12">
        <div className="card p-3 lg:col-span-4">
          <p className="px-2 pb-2 pt-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#7A8783]">Drivers ({drivers.length})</p>
          <div className="grid gap-1.5">
            {drivers.map((d) => {
              const k = kycById[d.id] || emptyKyc(d.id);
              const active = d.id === selectedId;
              return (
                <button key={d.id} onClick={() => { setSelectedId(d.id); setMsg(''); }} className={`rounded-xl px-3 py-2.5 text-left transition ${active ? 'bg-brand-700 text-white' : 'hover:bg-brand-50'}`}>
                  <span className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold">{d.name}</span>
                    {k.canGoLive ? <BadgeCheck className={`h-4 w-4 ${active ? 'text-white' : 'text-brand-600'}`} /> : null}
                  </span>
                  <span className={`block text-xs ${active ? 'text-brand-100' : 'text-[#7A8783]'}`}>{d.vehicleModel} • {d.vehicleNumber}</span>
                  <span className="mt-2 flex items-center gap-2">
                    <span className={`h-1.5 flex-1 overflow-hidden rounded-full ${active ? 'bg-white/25' : 'bg-sand-100'}`}>
                      <span className={`block h-full rounded-full ${active ? 'bg-white' : 'bg-brand-600'}`} style={{ width: `${k.completionPct}%` }} />
                    </span>
                    <span className={`text-[11px] font-bold ${active ? 'text-white' : 'text-[#5A6A66]'}`}>{k.completionPct}%</span>
                  </span>
                </button>
              );
            })}
            {drivers.length === 0 ? <p className="px-2 py-3 text-sm text-[#7A8783]">No drivers found — sign in as admin and hit Refresh.</p> : null}
          </div>
        </div>

        <div className="card p-5 lg:col-span-8">
          {!selKyc || !selected ? (
            <p className="text-sm text-[#7A8783]">Select a driver to review their documents.</p>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-display text-lg">{selected.name}</p>
                  <p className="text-xs text-[#7A8783]">{selected.vehicleModel} • {selected.vehicleNumber} • {selected.phone}</p>
                </div>
                <span className={`rounded-full px-3 py-1 text-xs font-bold ${selKyc.canGoLive ? 'bg-brand-700 text-white' : 'bg-sand-100 text-[#5A6A66]'}`}>
                  {selKyc.canGoLive ? 'Cleared to go live' : `${selKyc.verifiedCount}/6 verified`}
                </span>
              </div>

              {(selKyc.expiringSoon || []).length ? <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">Renewal due within 30 days: {(selKyc.expiringSoon as string[]).map((x) => KYC_LABELS[x] || x).join(', ')} — ask the driver to renew before expiry.</p> : null}
              {(selKyc.expiredDocs || []).length ? <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">Expired documents block go-live: {(selKyc.expiredDocs as string[]).map((x) => KYC_LABELS[x] || x).join(', ')}.</p> : null}

              <label className="label-text mt-4 block max-w-md">Reviewer note (optional, shown to driver)
                <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Photo unclear — please re-upload" className="input-field mt-1" />
              </label>

              <div className="mt-4 grid gap-2.5">
                {(selKyc.checklist || []).map((c: any) => (
                  <div key={c.docType} className="flex flex-wrap items-center gap-3 rounded-xl bg-sand-50 px-3.5 py-3 text-sm">
                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-[#3E4F49]">{KYC_LABELS[c.docType] || c.docType}</p>
                      <p className="truncate text-xs text-[#7A8783]">
                        {c.number ? `${c.number}${c.expiryDate ? ` • exp ${c.expiryDate}` : ''}` : 'Not submitted yet'}
                        {c.note ? ` • note: ${c.note}` : ''}
                      </p>
                    </div>
                    <span className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-bold ${pill(c.displayStatus)}`}>{String(c.displayStatus).replaceAll('_', ' ')}</span>
                    {c.displayStatus !== 'NOT_SUBMITTED' ? (
                      <span className="flex shrink-0 gap-1.5">
                        <button onClick={() => void review(c.docType, 'VERIFIED')} className="inline-flex items-center gap-1 rounded-lg bg-brand-700 px-2.5 py-1 text-xs font-semibold text-white transition hover:bg-brand-800">
                          <CheckCircle2 className="h-3.5 w-3.5" /> Verify
                        </button>
                        <button onClick={() => void review(c.docType, 'REJECTED')} className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-white px-2.5 py-1 text-xs font-semibold text-red-600 transition hover:bg-red-50">
                          <XCircle className="h-3.5 w-3.5" /> Reject
                        </button>
                      </span>
                    ) : null}
                  </div>
                ))}
              </div>
              <p className="mt-3 text-xs text-[#7A8783]">Every review is written to the audit log. Drivers can re-submit a rejected document from the Driver PWA.</p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
