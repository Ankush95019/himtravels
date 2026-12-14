'use client';
import { useEffect, useState } from 'react';
import { ScrollText } from 'lucide-react';
import { api } from '@/lib/api';

export default function AdminAudit() {
  const [rows, setRows] = useState<any[]>([]);
  const [msg, setMsg] = useState('');
  useEffect(() => { api.auditLog().then((r: any) => setRows(r?.data || r || [])).catch(() => setMsg('Audit API needs an admin session (GET /v1/admin/audit).')); }, []);
  return (
    <div className="card p-5 overflow-x-auto">
      <p className="flex items-center gap-2 font-display text-xl"><ScrollText className="h-5 w-5 text-brand-600" /> Audit log</p>
      <p className="mt-1 text-sm text-[#5A6A66]">Immutable record of sensitive actions (assignments, refunds, fare changes, logins) with actor, IP-ready metadata and timestamps. Super Admin/Admin only; never editable.</p>
      {msg ? <p className="mt-2 text-sm text-amber-700">{msg}</p> : null}
      <table className="mt-4 w-full min-w-[680px] text-left text-sm"><thead><tr className="border-b text-[#7A8783]"><th className="py-2">When</th><th>Actor</th><th>Action</th><th>Resource</th></tr></thead>
      <tbody>{rows.map((r: any) => (<tr key={r.id} className="border-b border-[#F4EFE6]"><td className="py-2">{new Date(r.at).toLocaleString('en-IN')}</td><td>{r.actorPhone || r.actorId || 'system'} ({r.actorRole || '-'})</td><td className="font-medium">{r.action}</td><td>{r.resourceType}:{r.resourceId}</td></tr>))}</tbody></table>
      {rows.length === 0 && !msg ? <p className="mt-3 text-sm text-[#7A8783]">No entries yet this session — assign a driver or publish a road alert to see entries land here.</p> : null}
    </div>
  );
}
