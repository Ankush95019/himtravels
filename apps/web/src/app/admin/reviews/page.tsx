'use client';
import { useEffect, useState } from 'react';
import { Star, ShieldCheck } from 'lucide-react';
import { api } from '@/lib/api';

export default function AdminReviews() {
  const [reviews, setReviews] = useState<any[]>([]);
  const [msg, setMsg] = useState('');
  useEffect(() => { api.reviews().then((r) => setReviews(r?.data || [])).catch(() => setMsg('API offline.')); }, []);
  return (
    <div className="card p-5">
      <p className="flex items-center gap-2 font-display text-xl"><Star className="h-5 w-5 text-brand-600" /> Verified-trip reviews</p>
      <p className="mt-1 flex items-center gap-1.5 text-sm text-[#5A6A66]"><ShieldCheck className="h-4 w-4 text-brand-600" /> Only COMPLETED trips can review (API-enforced) — moderation queue for abuse.</p>
      {msg ? <p className="mt-2 text-sm text-red-700">{msg}</p> : null}
      <div className="mt-4 space-y-3">{reviews.map((r: any) => (<div key={r.id} className="rounded-xl bg-sand-50 p-4"><p className="flex items-center gap-1 font-semibold">{r.driverName} {Array.from({ length: r.rating }).map((_, i) => <Star key={i} className="h-4 w-4 fill-amber-400 text-amber-400" />)}</p><p className="mt-1 text-sm text-[#3E4F4A]">{r.comment}</p><p className="mt-1 text-xs text-[#7A8783]">Verified trip • {new Date(r.createdAt).toLocaleDateString('en-IN')}</p></div>))}{reviews.length === 0 && !msg ? <p className="text-sm text-[#7A8783]">No reviews yet.</p> : null}</div>
    </div>
  );
}
