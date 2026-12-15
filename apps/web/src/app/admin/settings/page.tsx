'use client';

import { useEffect, useState } from 'react';
import {
  AlertTriangle, Building2, CalendarCheck, CheckCircle2, Mail, Megaphone,
  Percent, PhoneCall, RotateCcw, Save, Wrench,
} from 'lucide-react';
import { api } from '@/lib/api';
import { cn } from '@/lib/utils';

interface SettingsForm {
  maintenanceMode: boolean;
  bookingsOpen: boolean;
  announcementEnabled: boolean;
  announcementText: string;
  supportPhone: string;
  supportEmail: string;
  commissionPercent: number;
  platformName: string;
}

const DEFAULTS: SettingsForm = {
  maintenanceMode: false,
  bookingsOpen: true,
  announcementEnabled: false,
  announcementText: 'Price-locked fares on Chandigarh ↔ Himachal routes — no hidden charges, ever.',
  supportPhone: '+91 98000 00000',
  supportEmail: 'hello@giricab.in',
  commissionPercent: 12,
  platformName: 'GiriCab',
};

function Toggle({
  checked,
  onChange,
  label,
  desc,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  desc: string;
}) {
  return (
    <div className="flex items-start justify-between gap-4 py-1">
      <div>
        <p className="text-sm font-semibold text-ink-900">{label}</p>
        <p className="mt-0.5 text-xs leading-5 text-[#6B7C76]">{desc}</p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
        className={cn(
          'relative mt-0.5 h-7 w-12 flex-none rounded-full transition-colors duration-300',
          checked ? 'bg-gradient-to-r from-brand-500 to-brand-700 shadow-glow-brand' : 'bg-[#C7D2CB] shadow-inner dark:bg-white/15',
        )}
      >
        <span
          className={cn(
            'absolute left-0 top-1 h-5 w-5 rounded-full bg-white shadow-md ring-1 ring-black/10 transition-transform duration-300 ease-out',
            checked ? 'translate-x-6' : 'translate-x-1',
          )}
        />
      </button>
    </div>
  );
}

function SectionCard({
  icon: Icon,
  iconTone,
  title,
  desc,
  children,
}: {
  icon: typeof Wrench;
  iconTone: string;
  title: string;
  desc: string;
  children: React.ReactNode;
}) {
  return (
    <section className="card border-[#E3DDD2] bg-white/85 p-5 shadow-[0_10px_30px_rgba(22,34,29,0.05)] backdrop-blur sm:p-6">
      <div className="flex items-start gap-3">
        <span className={cn('flex h-10 w-10 flex-none items-center justify-center rounded-xl ring-1', iconTone)}>
          <Icon className="h-5 w-5" aria-hidden />
        </span>
        <div>
          <h2 className="font-display text-lg font-semibold text-ink-950">{title}</h2>
          <p className="mt-0.5 text-sm text-[#6B7C76]">{desc}</p>
        </div>
      </div>
      <div className="mt-4">{children}</div>
    </section>
  );
}

export default function AdminSettingsPage() {
  const [form, setForm] = useState<SettingsForm>(DEFAULTS);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const r: any = await api.getAdminSettings();
        if (!alive) return;
        if (r?.data) {
          setForm({
            maintenanceMode: !!r.data.maintenanceMode,
            bookingsOpen: r.data.bookingsOpen !== false,
            announcementEnabled: !!r.data.announcementEnabled,
            announcementText: r.data.announcementText || '',
            supportPhone: r.data.supportPhone || '',
            supportEmail: r.data.supportEmail || '',
            commissionPercent: typeof r.data.commissionPercent === 'number' ? r.data.commissionPercent : 12,
            platformName: r.data.platformName || 'GiriCab',
          });
        }
      } catch {
        if (alive) setLoadError('Could not load site settings from the API. Check the API is running, then refresh.');
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => { alive = false; };
  }, []);

  const set = <K extends keyof SettingsForm>(key: K, value: SettingsForm[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  const save = async () => {
    setSaving(true);
    setMsg(null);
    try {
      const r: any = await api.updateSettings({
        ...form,
        commissionPercent: Number(form.commissionPercent),
      });
      if (r?.data) {
        setForm((f) => ({
          ...f,
          maintenanceMode: !!r.data.maintenanceMode,
          bookingsOpen: r.data.bookingsOpen !== false,
          announcementEnabled: !!r.data.announcementEnabled,
          announcementText: r.data.announcementText || '',
          supportPhone: r.data.supportPhone || '',
          supportEmail: r.data.supportEmail || '',
          commissionPercent: r.data.commissionPercent,
          platformName: r.data.platformName || 'GiriCab',
        }));
      }
      setMsg({ type: 'ok', text: 'Settings saved — live across the site right now.' });
    } catch {
      setMsg({ type: 'err', text: 'Could not save settings. Check the API connection and try again.' });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6" aria-busy="true" aria-label="Loading site settings">
        <div className="h-9 w-56 animate-pulse rounded-lg bg-sand-200/80" />
        {[0, 1, 2].map((i) => (
          <div key={i} className="card border-[#E3DDD2] p-6">
            <div className="h-5 w-40 animate-pulse rounded bg-sand-200/80" />
            <div className="mt-4 h-4 w-2/3 animate-pulse rounded bg-sand-200/60" />
            <div className="mt-2 h-4 w-1/2 animate-pulse rounded bg-sand-200/60" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-semibold tracking-tight text-ink-950">Site settings</h2>
          <p className="mt-1 text-sm text-[#6B7C76]">Master controls for the public website — every change applies instantly, no deploy needed.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <span className={cn('inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold ring-1', form.maintenanceMode ? 'bg-red-50 text-red-700 ring-red-200' : 'bg-emerald-50 text-emerald-700 ring-emerald-200')}>
            <span className={cn('h-1.5 w-1.5 rounded-full', form.maintenanceMode ? 'bg-red-500' : 'bg-emerald-500')} />
            {form.maintenanceMode ? 'Maintenance ON' : 'Site live'}
          </span>
          <span className={cn('inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold ring-1', form.bookingsOpen ? 'bg-emerald-50 text-emerald-700 ring-emerald-200' : 'bg-amber-50 text-amber-700 ring-amber-200')}>
            <span className={cn('h-1.5 w-1.5 rounded-full', form.bookingsOpen ? 'bg-emerald-500' : 'bg-amber-500')} />
            {form.bookingsOpen ? 'Bookings open' : 'Bookings paused'}
          </span>
        </div>
      </div>

      {loadError && (
        <p className="flex items-start gap-2 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800 ring-1 ring-amber-200" role="alert">
          <AlertTriangle className="mt-0.5 h-4 w-4 flex-none" aria-hidden /> {loadError}
        </p>
      )}

      <SectionCard
        icon={Wrench}
        iconTone="bg-gradient-to-br from-red-100 to-red-200/60 text-red-700 ring-red-200"
        title="Site status"
        desc="Take the public site down for maintenance or pause new bookings without touching the admin or driver flows."
      >
        <div className="divide-y divide-[#ECEAE5]">
          <Toggle
            checked={form.maintenanceMode}
            onChange={(v) => set('maintenanceMode', v)}
            label="Maintenance mode"
            desc="Replaces every public page with a friendly “quick pit-stop” screen showing your support contacts. Admin and driver pages stay reachable."
          />
          <Toggle
            checked={form.bookingsOpen}
            onChange={(v) => set('bookingsOpen', v)}
            label="Accept new bookings"
            desc="Turn off to pause fare-search submissions site-wide (the widget shows a “bookings paused” notice). Existing bookings are unaffected."
          />
        </div>
        {form.maintenanceMode && (
          <p className="mt-3 flex items-start gap-2 rounded-xl bg-red-50 px-3 py-2.5 text-sm text-red-700 ring-1 ring-red-100" role="status">
            <AlertTriangle className="mt-0.5 h-4 w-4 flex-none" aria-hidden />
            Maintenance is ON — visitors currently see the pit-stop screen instead of the site.
          </p>
        )}
      </SectionCard>

      <SectionCard
        icon={Megaphone}
        iconTone="bg-gradient-to-br from-saffron-100 to-saffron-200/60 text-saffron-700 ring-saffron-200"
        title="Announcement bar"
        desc="The strip shown at the very top of every public page. Visitors can dismiss it; a new message shows again automatically."
      >
        <Toggle
          checked={form.announcementEnabled}
          onChange={(v) => set('announcementEnabled', v)}
          label="Show announcement bar"
          desc="When on, the bar appears above the header on the whole public site."
        />
        <div className="mt-4">
          <label className="label-text" htmlFor="annText">Announcement text</label>
          <input
            id="annText"
            className="input-field"
            maxLength={180}
            value={form.announcementText}
            onChange={(e) => set('announcementText', e.target.value)}
            placeholder="e.g. Monsoon offer: up to 10% off Shimla & Manali one-way fares"
          />
          <p className="mt-1 text-right text-[11px] text-[#7A8783]">{form.announcementText.length}/180</p>
        </div>
        {form.announcementEnabled && form.announcementText.trim() && (
          <div className="mt-2 rounded-xl bg-gradient-to-r from-brand-800 via-brand-700 to-brand-800 px-4 py-2 text-center text-[13px] font-medium text-white">
            {form.announcementText}
          </div>
        )}
      </SectionCard>

      <div className="grid gap-6 xl:grid-cols-2">
        <SectionCard
          icon={PhoneCall}
          iconTone="bg-gradient-to-br from-brand-100 to-brand-200/60 text-brand-700 ring-brand-200"
          title="Support contacts"
          desc="Shown in the header, mobile menu, footer paths and the maintenance screen."
        >
          <div className="space-y-4">
            <div>
              <label className="label-text" htmlFor="supportPhone">Support phone</label>
              <div className="relative">
                <PhoneCall className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7A8783]" aria-hidden />
                <input id="supportPhone" className="input-field pl-10" value={form.supportPhone} onChange={(e) => set('supportPhone', e.target.value)} placeholder="+91 98000 00000" />
              </div>
            </div>
            <div>
              <label className="label-text" htmlFor="supportEmail">Support email</label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7A8783]" aria-hidden />
                <input id="supportEmail" type="email" autoComplete="email" className="input-field pl-10" value={form.supportEmail} onChange={(e) => set('supportEmail', e.target.value)} placeholder="hello@giricab.in" />
              </div>
            </div>
          </div>
        </SectionCard>

        <SectionCard
          icon={Percent}
          iconTone="bg-gradient-to-br from-emerald-100 to-emerald-200/60 text-emerald-700 ring-emerald-200"
          title="Platform"
          desc="Commission drives the Admin → Analytics payout split. Applies to reporting; historic payouts are locked at booking time."
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label-text" htmlFor="commission">Commission % (0–40)</label>
              <div className="relative">
                <Percent className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7A8783]" aria-hidden />
                <input
                  id="commission"
                  type="number"
                  min={0}
                  max={40}
                  step={0.5}
                  inputMode="decimal"
                  className="input-field pl-10"
                  value={form.commissionPercent}
                  onChange={(e) => set('commissionPercent', Number(e.target.value))}
                />
              </div>
            </div>
            <div>
              <label className="label-text" htmlFor="platformName">Platform name</label>
              <div className="relative">
                <Building2 className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7A8783]" aria-hidden />
                <input id="platformName" className="input-field pl-10" maxLength={40} value={form.platformName} onChange={(e) => set('platformName', e.target.value)} />
              </div>
            </div>
          </div>
        </SectionCard>
      </div>

      <div className="card flex flex-col gap-3 border-[#E3DDD2] bg-white/85 p-5 shadow-[0_10px_30px_rgba(22,34,29,0.05)] backdrop-blur sm:flex-row sm:items-center sm:justify-between">
        <p className="flex items-start gap-2 text-xs leading-5 text-[#6B7C76]">
          <CalendarCheck className="mt-0.5 h-4 w-4 flex-none text-brand-600" aria-hidden />
          Changes apply instantly site-wide and are written to the audit log. Settings live in server memory for this deployment (reset on redeploy) — move to the database before commercial launch.
        </p>
        <div className="flex flex-none items-center gap-2">
          <button
            type="button"
            onClick={() => { setForm(DEFAULTS); setMsg(null); }}
            className="btn-secondary"
          >
            <RotateCcw className="h-4 w-4" aria-hidden /> Reset form
          </button>
          <button type="button" onClick={() => void save()} disabled={saving} className="btn-primary">
            {saving ? 'Saving…' : (<><Save className="h-4 w-4" aria-hidden /> Save settings</>)}
          </button>
        </div>
      </div>

      {msg && (
        <p
          className={cn(
            'pop-in flex items-center gap-2 rounded-xl px-4 py-3 text-sm ring-1',
            msg.type === 'ok' ? 'bg-emerald-50 text-emerald-800 ring-emerald-200' : 'bg-red-50 text-red-700 ring-red-200',
          )}
          role="status"
        >
          <CheckCircle2 className="h-4 w-4 flex-none" aria-hidden /> {msg.text}
        </p>
      )}
    </div>
  );
}
