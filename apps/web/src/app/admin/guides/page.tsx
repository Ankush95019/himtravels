'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { BookOpen, Plus, Trash2 } from 'lucide-react';
import { api } from '@/lib/api';

const EMPTY = { slug: '', title: '', subtitle: '', bestTime: '', daysRecommended: '', highlights: '', routeTips: '', permits: '', faqs: '' };

export default function AdminGuides() {
  const [list, setList] = useState<any[]>([]);
  const [f, setF] = useState(EMPTY);
  const [msg, setMsg] = useState('');

  const load = () => api.guides().then((r) => setList(r?.data || [])).catch(() => setMsg('API offline — guides will load when it is up.'));
  useEffect(() => { void load(); }, []);

  const lines = (s: string) => s.split('\n').map((x) => x.trim()).filter(Boolean);
  const submit = async (e: any) => {
    e.preventDefault();
    const body = {
      slug: f.slug.trim().toLowerCase().replace(/\s+/g, '-'),
      title: f.title, subtitle: f.subtitle, bestTime: f.bestTime, daysRecommended: f.daysRecommended,
      highlights: lines(f.highlights), routeTips: lines(f.routeTips), permits: lines(f.permits),
      faqs: lines(f.faqs).map((l) => { const [q, ...rest] = l.split('|'); return { q: (q || '').trim(), a: rest.join('|').trim() }; }).filter((x) => x.q),
    };
    try {
      await api.createGuide(body);
      setMsg(`Guide “${body.title}” saved (slug: ${body.slug}). It is live at /guides/${body.slug}.`);
      setF(EMPTY);
      load();
    } catch (err: any) {
      setMsg(err?.message || 'Save failed (ADMIN role required).');
    }
  };

  const edit = async (g: any) => {
    let full = g;
    try { const r: any = await api.guide(g.slug); if (r?.data) full = r.data; } catch { /* fall back to summary row */ }
    setF({
      slug: full.slug || '', title: full.title || '', subtitle: full.subtitle || '', bestTime: full.bestTime || '', daysRecommended: full.daysRecommended || '',
      highlights: (full.highlights || []).join('\n'), routeTips: (full.routeTips || []).join('\n'), permits: (full.permits || []).join('\n'),
      faqs: (full.faqs || []).map((x: any) => `${x.q} | ${x.a}`).join('\n'),
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const field = 'input-field';
  return (
    <div className="grid gap-5">
      <form onSubmit={submit} className="card card-3d p-5">
        <p className="flex items-center gap-2 font-display text-xl"><BookOpen className="h-5 w-5 text-brand-600" /> Destination guides (CMS)</p>
        <p className="mt-1 text-sm text-[#5A6A66]">Publish/edit SEO guides served at /guides. Lists (highlights, tips, permits) are one item per line; FAQs are “Question | Answer” per line. Saving under an existing slug updates it. ADMIN role required — saves are audit-logged.</p>
        {msg ? <p className="mt-2 text-sm text-brand-700">{msg}</p> : null}
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <input required placeholder="Slug (e.g. kasol)" value={f.slug} onChange={(e) => setF({ ...f, slug: e.target.value })} className={field} />
          <input required placeholder="Title (e.g. Kasol)" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} className={field} />
          <input placeholder="Subtitle" value={f.subtitle} onChange={(e) => setF({ ...f, subtitle: e.target.value })} className={field} />
          <input placeholder="Best time (e.g. Mar–Jun)" value={f.bestTime} onChange={(e) => setF({ ...f, bestTime: e.target.value })} className={field} />
          <input placeholder="Days recommended (e.g. 2–3 days)" value={f.daysRecommended} onChange={(e) => setF({ ...f, daysRecommended: e.target.value })} className={field} />
        </div>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <textarea rows={4} placeholder={"Highlights — one per line"} value={f.highlights} onChange={(e) => setF({ ...f, highlights: e.target.value })} className={field} />
          <textarea rows={4} placeholder={"Route tips — one per line"} value={f.routeTips} onChange={(e) => setF({ ...f, routeTips: e.target.value })} className={field} />
          <textarea rows={3} placeholder={"Permits — one per line"} value={f.permits} onChange={(e) => setF({ ...f, permits: e.target.value })} className={field} />
          <textarea rows={3} placeholder={"FAQs — Question | Answer per line"} value={f.faqs} onChange={(e) => setF({ ...f, faqs: e.target.value })} className={field} />
        </div>
        <button className="btn-primary mt-4"><Plus className="h-4 w-4" /> Publish / update guide</button>
      </form>

      <div className="card divide-y divide-[#F0EBE2] p-2">
        {list.map((g: any) => (
          <div key={g.slug} className="flex flex-wrap items-center justify-between gap-2 px-3 py-3 text-sm">
            <span><b>{g.title}</b> <span className="text-[#7A8783]">/guides/{g.slug} • updated {g.updatedAt}</span></span>
            <span className="flex items-center gap-3">
              <Link href={`/guides/${g.slug}`} className="text-brand-700 hover:underline">View</Link>
              <button onClick={() => edit(g)} className="text-brand-700 hover:underline">Edit</button>
              <button onClick={async () => { if (!confirm(`Delete guide "${g.title}"?`)) return; try { await api.deleteGuide(g.slug); setMsg(`Guide "${g.title}" deleted.`); load(); } catch (err: any) { setMsg(err?.message || 'Delete failed — admin login required.'); } }} className="flex items-center gap-1 text-red-600 hover:underline"><Trash2 className="h-3.5 w-3.5" />Delete</button>
            </span>
          </div>
        ))}
        {list.length === 0 ? <p className="px-3 py-4 text-sm text-[#7A8783]">No guides loaded.</p> : null}
      </div>
    </div>
  );
}
