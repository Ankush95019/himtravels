import { Phone, Star, FileCheck, AlertCircle, ShieldCheck, Car, Users } from 'lucide-react';

const drivers = [
  { name: 'Suresh Thakur', phone: '+91 99000 00101', vehicle: 'HP01AB1234 · Dzire (Sedan)', hill: true, snow: true, rating: 4.9, trips: 420, status: 'Verified', docs: 'All clear' },
  { name: 'Amit Sharma', phone: '+91 99000 00102', vehicle: 'HP02CD5678 · Ertiga (SUV)', hill: true, snow: false, rating: 4.7, trips: 210, status: 'Verified', docs: 'PUC expires soon' },
  { name: 'Vikram Rana', phone: '+91 99000 00103', vehicle: 'Unassigned', hill: true, snow: true, rating: 4.8, trips: 560, status: 'Verified', docs: 'All clear' },
  { name: 'Rakesh Kumar', phone: '+91 99000 00104', vehicle: 'PB65XY9988 · Innova Crysta', hill: false, snow: false, rating: 4.5, trips: 88, status: 'Pending verification', docs: 'Police verification pending' },
];

const vehicles = [
  { plate: 'HP01AB1234', model: 'Maruti Dzire 2023', category: 'Sedan', owner: 'Himalayan Fleet', permit: 'Valid', insurance: 'Valid', puc: 'Valid' },
  { plate: 'HP02CD5678', model: 'Maruti Ertiga 2024', category: 'SUV Ertiga', owner: 'Himalayan Fleet', permit: 'Valid', insurance: 'Valid', puc: 'Exp 15 Dec 2026' },
  { plate: 'PB65XY9988', model: 'Toyota Innova Crysta 2022', category: 'Innova Crysta', owner: 'Himalayan Fleet', permit: 'Valid', insurance: 'Exp 20 Jan 2027', puc: 'Valid' },
];

export default function AdminDriversPage() {
  const verified = drivers.filter((d) => d.status === 'Verified').length;
  const attention = [...drivers.filter((d) => d.docs.toLowerCase().includes('pending') || d.docs.toLowerCase().includes('exp')),
    ...vehicles.filter((v) => [v.permit, v.insurance, v.puc].some((x) => x.toLowerCase().includes('exp')))].length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-brand-700">Fleet &amp; people</p>
          <h2 className="mt-1 font-display text-3xl font-semibold tracking-tight text-ink-950">Drivers &amp; Vehicles</h2>
          <p className="mt-1.5 text-sm text-[#6B7C76]">Verify documents, track expiry, and manage hill-certified drivers.</p>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <SummaryCard icon={Users} label="Drivers" value={String(drivers.length)} sub={`${verified} verified`} tone="text-brand-700 bg-brand-50 ring-brand-100" />
        <SummaryCard icon={Car} label="Vehicles" value={String(vehicles.length)} sub="Active fleet records" tone="text-saffron-700 bg-saffron-50 ring-saffron-100" />
        <SummaryCard icon={ShieldCheck} label="Needs attention" value={String(attention)} sub={attention ? 'Docs expiring / pending' : 'All clear'} tone={attention ? 'text-amber-700 bg-amber-50 ring-amber-100' : 'text-emerald-700 bg-emerald-50 ring-emerald-100'} />
      </div>

      <div className="card overflow-hidden border-[#E3DDD2] bg-white/85 shadow-[0_10px_30px_rgba(22,34,29,0.05)] backdrop-blur">
        <div className="flex items-center justify-between border-b border-[#ECEAE5] bg-gradient-to-r from-brand-50/60 to-transparent px-5 py-4">
          <div>
            <h3 className="font-display text-lg font-semibold text-ink-950">Drivers</h3>
            <p className="mt-0.5 text-xs text-[#6B7C76]">Hill-readiness and document status at a glance.</p>
          </div>
          <span className="rounded-full bg-white px-2.5 py-1 text-[11px] font-semibold text-[#6B7C76] ring-1 ring-[#E6E2DA]">{drivers.length} total</span>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-sand-50/80 text-[11px] uppercase tracking-[0.12em] text-[#6B7C76]">
              <tr>
                <th className="px-5 py-3 font-semibold">Driver</th>
                <th className="px-5 py-3 font-semibold">Vehicle</th>
                <th className="px-5 py-3 font-semibold">Rating</th>
                <th className="px-5 py-3 font-semibold">Trips</th>
                <th className="px-5 py-3 font-semibold">Badges</th>
                <th className="px-5 py-3 font-semibold">Documents</th>
                <th className="px-5 py-3 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#ECEAE5]">
              {drivers.map((d) => (
                <tr key={d.phone} className="transition-colors hover:bg-brand-50/25">
                  <td className="px-5 py-3">
                    <p className="font-medium text-ink-900">{d.name}</p>
                    <p className="mt-0.5 flex items-center gap-1 text-xs text-[#7A8783]"><Phone className="h-3 w-3" />{d.phone}</p>
                  </td>
                  <td className="px-5 py-3 text-[#5A6A66]">{d.vehicle}</td>
                  <td className="px-5 py-3"><span className="inline-flex items-center gap-1 font-medium text-ink-900"><Star className="h-3.5 w-3.5 fill-saffron-400 text-saffron-400" />{d.rating}</span></td>
                  <td className="px-5 py-3 text-[#5A6A66]">{d.trips}</td>
                  <td className="px-5 py-3">
                    <div className="flex flex-wrap gap-1.5">
                      {d.hill && <span className="rounded-full bg-brand-50 px-2 py-0.5 text-[10px] font-semibold text-brand-700 ring-1 ring-inset ring-brand-100">Hill-certified</span>}
                      {d.snow && <span className="rounded-full bg-sky-50 px-2 py-0.5 text-[10px] font-semibold text-sky-700 ring-1 ring-inset ring-sky-100">Snow-ready</span>}
                      {!d.hill && !d.snow && <span className="text-xs text-[#9AA5A1]">—</span>}
                    </div>
                  </td>
                  <td className="px-5 py-3">
                    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium ${d.docs.includes('pending') || d.docs.includes('expires') ? 'bg-amber-50 text-amber-800 ring-1 ring-inset ring-amber-100' : 'bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-100'}`}>
                      {d.docs.includes('pending') || d.docs.includes('expires') ? <AlertCircle className="h-3.5 w-3.5" /> : <FileCheck className="h-3.5 w-3.5" />}
                      {d.docs}
                    </span>
                  </td>
                  <td className="px-5 py-3">
                    <span className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ring-inset ${d.status === 'Verified' ? 'bg-emerald-50 text-emerald-700 ring-emerald-200' : 'bg-amber-50 text-amber-700 ring-amber-200'}`}>
                      {d.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card overflow-hidden border-[#E3DDD2] bg-white/85 shadow-[0_10px_30px_rgba(22,34,29,0.05)] backdrop-blur">
        <div className="flex items-center justify-between border-b border-[#ECEAE5] bg-gradient-to-r from-sand-50 to-transparent px-5 py-4">
          <div>
            <h3 className="font-display text-lg font-semibold text-ink-950">Vehicles</h3>
            <p className="mt-0.5 text-xs text-[#6B7C76]">Compliance and assignment records (demo data).</p>
          </div>
          <span className="rounded-full bg-white px-2.5 py-1 text-[11px] font-semibold text-[#6B7C76] ring-1 ring-[#E6E2DA]">{vehicles.length} total</span>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-sand-50/80 text-[11px] uppercase tracking-[0.12em] text-[#6B7C76]">
              <tr>
                <th className="px-5 py-3 font-semibold">Plate</th>
                <th className="px-5 py-3 font-semibold">Vehicle</th>
                <th className="px-5 py-3 font-semibold">Category</th>
                <th className="px-5 py-3 font-semibold">Owner</th>
                <th className="px-5 py-3 font-semibold">Permit</th>
                <th className="px-5 py-3 font-semibold">Insurance</th>
                <th className="px-5 py-3 font-semibold">PUC</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#ECEAE5]">
              {vehicles.map((v) => (
                <tr key={v.plate} className="transition-colors hover:bg-brand-50/25">
                  <td className="px-5 py-3 font-mono text-xs font-semibold text-ink-900">{v.plate}</td>
                  <td className="px-5 py-3 text-[#4D5F59]">{v.model}</td>
                  <td className="px-5 py-3 text-[#5A6A66]">{v.category}</td>
                  <td className="px-5 py-3 text-[#5A6A66]">{v.owner}</td>
                  <td className="px-5 py-3"><DocStatus value={v.permit} /></td>
                  <td className="px-5 py-3"><DocStatus value={v.insurance} /></td>
                  <td className="px-5 py-3"><DocStatus value={v.puc} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function SummaryCard({ icon: Icon, label, value, sub, tone }: { icon: any; label: string; value: string; sub: string; tone: string }) {
  return (
    <div className="card flex items-center gap-4 border-[#E3DDD2] bg-white/85 p-4 shadow-[0_8px_22px_rgba(22,34,29,0.04)] backdrop-blur">
      <div className={`flex h-11 w-11 items-center justify-center rounded-2xl ring-1 ${tone}`}><Icon className="h-5 w-5" /></div>
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#7A8783]">{label}</p>
        <p className="font-display text-2xl font-semibold text-ink-950">{value}</p>
        <p className="text-xs text-[#6B7C76]">{sub}</p>
      </div>
    </div>
  );
}

function DocStatus({ value }: { value: string }) {
  const warn = value.toLowerCase().includes('exp') || value.toLowerCase().includes('pending');
  return (
    <span className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset ${warn ? 'bg-amber-50 text-amber-800 ring-amber-100' : 'bg-emerald-50 text-emerald-700 ring-emerald-100'}`}>
      {value}
    </span>
  );
}
