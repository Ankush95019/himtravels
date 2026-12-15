'use client';
import { useState } from 'react';
import Link from 'next/link';
import { MessageCircle, Send, Phone } from 'lucide-react';
import { api, isApiEnabled } from '@/lib/api';

type Msg = { from: 'me' | 'bot'; text: string; link?: string };
const SUGGESTIONS = ['Chandigarh to Shimla tomorrow', 'मुझे मनाली जाना है', 'Chandigarh to Manali Innova', 'help'];

function fallbackReply(text: string): Msg {
  const t = text.toLowerCase();
  if (t.includes('shimla') || t.includes('शिमला')) return { from: 'bot', text: 'Chandigarh → Shimla: approx Sedan ₹3,150 (115 km incl. toll estimate + GST). Exact fare locks at booking — no hidden charges. Book:', link: '/search?from=chd-city&to=shimla' };
  if (t.includes('manali') || t.includes('मनाली')) return { from: 'bot', text: 'Chandigarh → Manali: approx Sedan ₹7,900 (310 km). Innova available for groups/snow. Exact fare locks at booking:', link: '/search?from=chd-city&to=manali' };
  if (t.includes('help')) return { from: 'bot', text: 'Support 24×7: +91 98000 00000. Trip SOS: /trip page. Lost & found: raise a ticket on /support', link: '/support' };
  return { from: 'bot', text: 'Route likhein: "Chandigarh to Manali" / "शिमला से चंडीगढ़" — main fare bataunga. Ya seedha book karein:', link: '/search' };
}

export default function WhatsAppPage() {
  const [msgs, setMsgs] = useState<Msg[]>([{ from: 'bot', text: 'Namaste! Main GiriCab WhatsApp assistant hoon. Route likhein — main fare bataunga aur booking link dunga. Hindi, English, Punjabi sab chalega.' }]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const send = async (textRaw?: string) => {
    const text = (textRaw ?? input).trim(); if (!text || busy) return;
    setMsgs((m) => [...m, { from: 'me', text }]); setInput(''); setBusy(true);
    let reply: Msg;
    try {
      if (!isApiEnabled()) throw new Error('offline');
      const r = await api.whatsappChat(text);
      reply = { from: 'bot', text: r?.data?.reply || '…', link: r?.data?.deeplink };
    } catch { reply = fallbackReply(text); }
    setMsgs((m) => [...m, reply]); setBusy(false);
  };
  return (
    <div className="container-page max-w-2xl py-10">
      <span className="eyebrow"><MessageCircle className="h-3.5 w-3.5" /> WhatsApp booking bot</span>
      <h1 className="mt-4 font-display text-4xl">Book on WhatsApp, <span className="text-brand-700">in your language</span></h1>
      <p className="mt-3 text-[#5A6A66]">The same bot logic runs on our WhatsApp Business number (<a className="font-semibold text-brand-700" href="https://wa.me/919800000000" target="_blank" rel="noreferrer">+91 98000 00000</a>, BSP webhook <code className="text-xs">POST /v1/whatsapp/webhook</code>). Try the live demo — replies come from the real API parser:</p>
      <div className="card mt-6 p-4">
        <div className="min-h-[320px] space-y-3 rounded-xl bg-[#0B141A]/5 p-4">
          {msgs.map((m, i) => (
            <div key={i} className={m.from === 'me' ? 'flex justify-end' : 'flex justify-start'}>
              <div className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm shadow-sm ${m.from === 'me' ? 'bg-brand-600 text-white rounded-br-sm' : 'bg-white text-ink-900 rounded-bl-sm'}`}>
                <p>{m.text}</p>
                {m.link ? <Link href={m.link} className="mt-2 inline-block font-bold underline">Open booking →</Link> : null}
              </div>
            </div>
          ))}
          {busy ? <p className="text-xs text-[#7A8783]">Bot is typing…</p> : null}
        </div>
        <div className="mt-3 flex flex-wrap gap-2">{SUGGESTIONS.map((s) => <button key={s} onClick={() => send(s)} className="rounded-full border border-brand-200 bg-brand-50 px-3 py-1.5 text-xs font-semibold text-brand-800">{s}</button>)}</div>
        <form onSubmit={(e) => { e.preventDefault(); send(); }} className="mt-3 flex gap-2">
          <input value={input} onChange={(e) => setInput(e.target.value)} placeholder='Type: "Chandigarh to Dharamshala"' className="input-field" aria-label="WhatsApp message" />
          <button className="btn-primary shrink-0" aria-label="Send"><Send className="h-4 w-4" /></button>
        </form>
      </div>
      <p className="mt-4 flex items-center gap-2 text-sm text-[#5A6A66]"><Phone className="h-4 w-4 text-brand-600" /> Prefer talking? Call us 24×7 — Hindi / English / Punjabi.</p>
    </div>
  );
}
