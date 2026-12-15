'use client';
import { useEffect, useState } from 'react';
import { Rocket, RefreshCw, CheckCircle2, Circle, TrendingUp, Route as RouteIcon, BookOpen, IndianRupee, IdCard, Headset } from 'lucide-react';
import { api } from '@/lib/api';

const MANUAL_KEYS = [
  { key: 'fareRulesConfirmed', label: 'Fare rules confirmed', icon: IndianRupee },
  { key: 'driversOnboarded', label: 'Driver onboarding drive done', icon: IdCard },
  { key: 'supportStaffed', label: 'Local support staffed', icon: Headset },
] as const;

const STATUS_STYLE: Record<string, string> = {
  CANDIDATE: 'bg-amber-100 text-amber-800',
  PREPARING: 'bg-sky-100 text-sky-800',
  LIVE: 'bg-brand-700 text-white',
  PAUSED: 'bg-stone-200 text-stone-600',
};

export default function AdminCityLaunches() {
  const [items, setItems] = useState<any[]>([]);
  const [city, setCity] = useState('');
  const [cityId, setCityId] = useState('');
  const [msg, setMsg] = useState('');
  const [busyCity, setBusyCity] = useState('');
  const [loading, setLoading] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const r: any = await api.listCityLaunches();
      setItems(r?.data || []);
      setMsg('');
    } catch (err: any) {
      setMsg(err?.message || 'Could not load city launches (admin login required).');
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { void load(); }, []);

  const create = async () => {
    if (!city.trim()) return;
    setBusyCity('__new__');
    try {
      await api.createCityLaunch(city.trim(), cityId.trim() || undefined);
      setCity(''); setCityId('');
      await load();
    } catch (e: any) {
      setMsg(e?.message || 'Could not add this city.');
    } finally { setBusyCity(''); }
  };

  const toggleManual = async (item: any, key: string) => {
    setBusyCity(item.city);
    try {
      await api.updateCityLaunch(item.city, { manual: { ...(item.manual || {}), [key]: !item.manual?.[key] } });
      await load();
    } catch (e: any) {
      setMsg(e?.message || 'Update failed.');
    } finally { setBusyCity(''); }
  };

  const setStatus = async (item: any, status: string) => {
    setBusyCity(item.city);
    try {
      await api.updateCityLaunch(item.city, { status });
      setMsg('');
      await load();
    } catch (e: any) {
      setMsg(e?.message || 'Could not change status.');
    } finally { setBusyCity(''); }
  };

  return (
    <div className="grid gap-5">
      <div className="card p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="flex items-center gap-2 font-display text-xl"><Rocket className="h-5 w-5 text-brand-600" /> City launch readiness</p>
          <button onClick={() => void load()} className="inline-flex items-center gap-2 rounded-xl border border-[#D8D3C9] bg-white px-3 py-2 text-sm font-medium text-[#5A6A66] transition hover:bg-brand-50">
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} /> Refresh
          </button>
        </div>
        <p className="mt-1 text-sm text-[#5A6A66]">
          A city goes <b>LIVE</b> only when all six signals are green: 10+ demand searches, a live route,
          a published guide, confirmed fare rules, drivers onboarded, and local support staffed.
          The first three update automatically from platform data; ops tick the rest.
        </p>
        {msg ? <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{msg}</p> : null}
        <div className="mt-4 flex flex-wrap gap-2">
          <input value={city} onChange={(e) => setCity(e.target.value)} placeholder="Candidate city (e.g. Leh)" className="input-field max-w-[240px] flex-1" onKeyDown={(e) => { if (e.key === 'Enter') void create(); }} />
          <input value={cityId} onChange={(e) => setCityId(e.target.value)} placeholder="City slug in routes (optional)" className="input-field max-w-[240px] flex-1" />
          <button onClick={() => void create()} disabled={!city.trim() || busyCity === '__new__'} className="btn-primary disabled:opacity-50">
            <Rocket className="h-4 w-4" /> Add candidate
          </button>
        </div>
      </div>

      {items.length === 0 ? (
        <div className="card p-5 text-sm text-[#7A8783]">No launch candidates yet. Add a city above — demand from unserved searches lands here first.</div>
      ) : null}

      <div className="grid gap-4 xl:grid-cols-2">
        {items.map((item) => (
          <div key={item.city} className="card p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="font-display text-lg">{item.city}{item.cityId ? <span className="ml-2 text-xs font-normal text-[#7A8783]">#{item.cityId}</span> : null}</p>
                <p className="mt-0.5 text-xs text-[#7A8783]">
                  <TrendingUp className="mr-1 inline h-3.5 w-3.5" />{item.demandCount} searches
                  <RouteIcon className="ml-3 mr-1 inline h-3.5 w-3.5" />{item.routesTouching} routes
                  <BookOpen className="ml-3 mr-1 inline h-3.5 w-3.5" />{item.guidePublished ? 'Guide live' : 'No guide'}
                </p>
              </div>
              <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${STATUS_STYLE[item.status] || ''}`}>{item.status}</span>
            </div>

            <div className="mt-3 flex items-center gap-2">
              <div className="h-2 flex-1 overflow-hidden rounded-full bg-[#ECEAE5]">
                <div className="h-full rounded-full bg-brand-600 transition-all" style={{ width: `${item.readinessPct}%` }} />
              </div>
              <span className="text-sm font-semibold text-[#3E4F49]">{item.readinessPct}%</span>
            </div>

            <div className="mt-3 grid gap-1.5">
              {(item.checklist || []).map((c: any) => (
                <p key={c.key} className={`flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm ${c.done ? 'bg-brand-50 text-brand-900' : 'bg-sand-50 text-[#5A6A66]'}`}>
                  {c.done ? <CheckCircle2 className="h-4 w-4 shrink-0 text-brand-700" /> : <Circle className="h-4 w-4 shrink-0 text-[#B8B2A6]" />}
                  <span className="flex-1">{c.label}</span>
                  <span className="text-xs text-[#7A8783]">{c.detail}</span>
                </p>
              ))}
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[#ECEAE5] pt-3">
              {MANUAL_KEYS.map(({ key, label, icon: Icon }) => {
                const on = !!item.manual?.[key];
                return (
                  <button
                    key={key}
                    disabled={busyCity === item.city}
                    onClick={() => void toggleManual(item, key)}
                    className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-medium transition disabled:opacity-50 ${on ? 'border-brand-700 bg-brand-700 text-white' : 'border-[#D8D3C9] bg-white text-[#5A6A66] hover:bg-brand-50'}`}
                  >
                    <Icon className="h-3.5 w-3.5" /> {label}: {on ? 'Done' : 'Pending'}
                  </button>
                );
              })}
            </div>

            <div className="mt-3 flex flex-wrap gap-2">
              {item.status !== 'LIVE' ? (
                <button disabled={busyCity === item.city} onClick={() => void setStatus(item, 'LIVE')} className="btn-primary px-3 py-1.5 text-sm disabled:opacity-50">
                  <Rocket className="h-4 w-4" /> Go live{item.canLaunch ? '' : ' (gated)'}
                </button>
              ) : (
                <button disabled={busyCity === item.city} onClick={() => void setStatus(item, 'PAUSED')} className="inline-flex items-center gap-2 rounded-xl border border-[#D8D3C9] bg-white px-3 py-1.5 text-sm font-medium text-[#5A6A66] hover:bg-brand-50 disabled:opacity-50">
                  Pause city
                </button>
              )}
              {item.status === 'CANDIDATE' ? (
                <button disabled={busyCity === item.city} onClick={() => void setStatus(item, 'PREPARING')} className="inline-flex items-center rounded-xl border border-[#D8D3C9] bg-white px-3 py-1.5 text-sm font-medium text-[#5A6A66] hover:bg-brand-50 disabled:opacity-50">
                  Mark preparing
                </button>
              ) : null}
              {item.status === 'PAUSED' ? (
                <button disabled={busyCity === item.city} onClick={() => void setStatus(item, 'PREPARING')} className="inline-flex items-center rounded-xl border border-[#D8D3C9] bg-white px-3 py-1.5 text-sm font-medium text-[#5A6A66] hover:bg-brand-50 disabled:opacity-50">
                  Resume preparing
                </button>
              ) : null}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
