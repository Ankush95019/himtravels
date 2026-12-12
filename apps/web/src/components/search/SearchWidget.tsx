'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeftRight, Calendar, Clock, MapPin, Users, Briefcase, Search, Plane, Navigation } from 'lucide-react';
import { cn } from '@/lib/utils';
import { LOCATIONS } from '@/lib/data';
import { useAppStore, type SearchState } from '@/lib/store';

const bookingTypes: { value: SearchState['bookingType']; label: string; icon?: typeof MapPin }[] = [
  { value: 'ONE_WAY', label: 'One way' },
  { value: 'ROUND_TRIP', label: 'Round trip' },
  { value: 'LOCAL_HOURLY', label: 'Local (8hr/80km)' },
  { value: 'AIRPORT_TRANSFER', label: 'Airport transfer', icon: Plane },
];

interface Props {
  compact?: boolean;
  className?: string;
  onSearch?: () => void;
}

export function SearchWidget({ compact, className, onSearch }: Props) {
  const router = useRouter();
  const { search, setSearch } = useAppStore();
  const [error, setError] = useState<string | null>(null);

  const fromOptions = useMemo(() => LOCATIONS, []);
  const toOptions = useMemo(() => LOCATIONS, []);

  const setField = <K extends keyof SearchState>(key: K, value: SearchState[K]) => {
    setSearch({ [key]: value });
    setError(null);
  };

  const swap = () => {
    setSearch({ fromId: search.toId, toId: search.fromId });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!search.fromId || !search.toId) {
      setError('Please select both pickup and drop locations.');
      return;
    }
    if (search.fromId === search.toId) {
      setError('Pickup and drop cannot be the same.');
      return;
    }
    if (!search.pickupAt) {
      setError('Please select a pickup date and time.');
      return;
    }
    if (search.bookingType === 'ROUND_TRIP' && !search.returnAt) {
      setError('Please select a return date for round trips.');
      return;
    }
    if (search.bookingType === 'ROUND_TRIP' && search.returnAt && new Date(search.returnAt) <= new Date(search.pickupAt)) {
      setError('Return must be after pickup.');
      return;
    }
    setError(null);
    onSearch?.();
    const params = new URLSearchParams({
      from: search.fromId,
      to: search.toId,
      type: search.bookingType,
      pickup: search.pickupAt,
      pax: String(search.passengers),
      bags: String(search.luggage),
    });
    if (search.bookingType === 'ROUND_TRIP' && search.returnAt) {
      params.set('return', search.returnAt);
    }
    router.push(`/search?${params.toString()}`);
  };

  return (
    <div className={cn('card p-4 sm:p-5 lg:p-6', className)}>
      <div className="flex flex-wrap gap-2">
        {bookingTypes.map((t) => {
          const active = search.bookingType === t.value;
          return (
            <button
              key={t.value}
              type="button"
              onClick={() => setField('bookingType', t.value)}
              className={cn(
                'inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition-all',
                active
                  ? 'bg-brand-600 text-white shadow-sm'
                  : 'bg-[#F3F1EC] text-[#5A6A66] hover:bg-brand-50 hover:text-brand-700'
              )}
            >
              {t.icon ? <t.icon className="h-3.5 w-3.5" /> : null}
              {t.label}
            </button>
          );
        })}
      </div>

      <form onSubmit={handleSubmit} className="mt-5">
        <div className={cn('grid gap-3', compact ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-2 xl:grid-cols-12 xl:items-end')}>
          {/* From */}
          <div className={cn(compact ? '' : 'xl:col-span-3')}>
            <label className="label-text" htmlFor="from">Pickup location</label>
            <div className="relative">
              <MapPin className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-600" />
              <select
                id="from"
                value={search.fromId}
                onChange={(e) => setField('fromId', e.target.value)}
                className="input-field appearance-none py-3.5 pl-10 pr-10"
              >
                <option value="">Select pickup</option>
                <optgroup label="Chandigarh & Tricity">
                  {fromOptions.filter((l) => ['Chandigarh', 'Punjab', 'Haryana'].includes(l.state)).map((l) => (
                    <option key={l.id} value={l.id}>{l.name}</option>
                  ))}
                </optgroup>
                <optgroup label="Himachal Pradesh">
                  {fromOptions.filter((l) => l.state === 'Himachal Pradesh').map((l) => (
                    <option key={l.id} value={l.id}>{l.name}</option>
                  ))}
                </optgroup>
              </select>
              <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-[#8A9692]">▾</span>
            </div>
          </div>

          {/* Swap */}
          <div className={cn('flex items-end justify-center', compact ? 'hidden' : 'xl:col-span-1')}>
            <button
              type="button"
              onClick={swap}
              className="mb-1 flex h-11 w-11 items-center justify-center rounded-xl border border-[#D8D3C9] bg-white text-[#5A6A66] transition-all hover:border-brand-300 hover:bg-brand-50 hover:text-brand-700"
              aria-label="Swap pickup and drop"
              title="Swap pickup and drop"
            >
              <ArrowLeftRight className="h-4 w-4" />
            </button>
          </div>

          {/* To */}
          <div className={cn(compact ? '' : 'xl:col-span-3')}>
            <label className="label-text" htmlFor="to">Drop location</label>
            <div className="relative">
              <Navigation className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-saffron-500" />
              <select
                id="to"
                value={search.toId}
                onChange={(e) => setField('toId', e.target.value)}
                className="input-field appearance-none py-3.5 pl-10 pr-10"
              >
                <option value="">Select drop</option>
                <optgroup label="Himachal Pradesh">
                  {toOptions.filter((l) => l.state === 'Himachal Pradesh').map((l) => (
                    <option key={l.id} value={l.id}>{l.name}</option>
                  ))}
                </optgroup>
                <optgroup label="Chandigarh & Tricity">
                  {toOptions.filter((l) => ['Chandigarh', 'Punjab', 'Haryana'].includes(l.state)).map((l) => (
                    <option key={l.id} value={l.id}>{l.name}</option>
                  ))}
                </optgroup>
              </select>
              <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-[#8A9692]">▾</span>
            </div>
          </div>

          {/* Pickup date/time */}
          <div className={cn(compact ? '' : search.bookingType === 'ROUND_TRIP' ? 'xl:col-span-2' : 'xl:col-span-3')}>
            <label className="label-text" htmlFor="pickupAt">Pickup date & time</label>
            <div className="relative">
              <Calendar className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B7C76]" />
              <input
                id="pickupAt"
                type="datetime-local"
                value={search.pickupAt}
                onChange={(e) => setField('pickupAt', e.target.value)}
                className="input-field py-3.5 pl-10"
                min={new Date().toISOString().slice(0, 16)}
              />
            </div>
          </div>

          {/* Return date */}
          {search.bookingType === 'ROUND_TRIP' && (
            <div className={cn(compact ? '' : 'xl:col-span-2')}>
              <label className="label-text" htmlFor="returnAt">Return date & time</label>
              <div className="relative">
                <Clock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B7C76]" />
                <input
                  id="returnAt"
                  type="datetime-local"
                  value={search.returnAt}
                  onChange={(e) => setField('returnAt', e.target.value)}
                  className="input-field py-3.5 pl-10"
                  min={search.pickupAt || undefined}
                />
              </div>
            </div>
          )}

          {/* Pax + submit */}
          <div className={cn('grid grid-cols-2 gap-3', compact ? '' : search.bookingType === 'ROUND_TRIP' ? 'xl:col-span-1' : 'xl:col-span-2')}>
            <div className={search.bookingType === 'ROUND_TRIP' ? 'col-span-2' : ''}>
              <label className="label-text" htmlFor="pax">Passengers</label>
              <div className="relative">
                <Users className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B7C76]" />
                <select
                  id="pax"
                  value={search.passengers}
                  onChange={(e) => setField('passengers', Number(e.target.value))}
                  className="input-field appearance-none py-3.5 pl-10 pr-8"
                >
                  {[1,2,3,4,5,6,7,8,9,10,12,14,17].map((n) => (
                    <option key={n} value={n}>{n} {n === 1 ? 'passenger' : 'passengers'}</option>
                  ))}
                </select>
                <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-[#8A9692]">▾</span>
              </div>
            </div>
            {search.bookingType !== 'ROUND_TRIP' && !compact && (
              <div className="hidden">
                {/* luggage kept in state, shown on next step */}
              </div>
            )}
          </div>

          {/* Submit */}
          <div className={cn(compact ? '' : 'xl:col-span-12')}>
            <div className={cn('flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between', compact ? 'mt-2' : 'mt-2')}>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#6B7C76]">
                <span className="inline-flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />All-inclusive fares</span>
                <span className="inline-flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />Free cancellation up to 24 hrs</span>
                <span className="inline-flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />Hill-certified drivers</span>
              </div>
              <button type="submit" className="btn-dawn w-full sm:w-auto sm:min-w-[220px]">
                <Search className="h-4 w-4" />
                See fares
              </button>
            </div>
          </div>
        </div>

        {error && (
          <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">
            {error}
          </p>
        )}
      </form>
    </div>
  );
}
