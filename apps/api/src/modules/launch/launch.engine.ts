/**
 * City-launch readiness (Phase 5 scale playbook) — pure functions.
 *
 * A candidate city becomes launchable when six signals are green:
 * proven demand (searches), a live route, a published guide, and three
 * ops-owned manual checks (fare rules confirmed, driver onboarding
 * drive done, local support staffed). Auto signals are computed from
 * live platform data at read time; manual checks are toggled by ops.
 */

export type LaunchStatus = 'CANDIDATE' | 'PREPARING' | 'LIVE' | 'PAUSED';

export interface LaunchManualChecks {
  fareRulesConfirmed: boolean;
  driversOnboarded: boolean;
  supportStaffed: boolean;
}

export interface LaunchSignals {
  demandCount: number;
  routesTouching: number;
  guidePublished: boolean;
  manual: LaunchManualChecks;
}

export const DEMAND_PROVEN_THRESHOLD = 10;

export function slugifyCity(name: string): string {
  return String(name || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function cityDemandCount(demand: any[], city: string): number {
  const key = slugifyCity(city);
  if (!key) return 0;
  let n = 0;
  for (const d of demand ?? []) {
    const hay = `${slugifyCity(d?.from ?? '')} ${slugifyCity(d?.to ?? '')}`;
    if (hay.includes(key)) n += 1;
  }
  return n;
}

export function routesTouchingCity(routes: any[], city: string, cityId?: string): number {
  const key = slugifyCity(city);
  const idKey = slugifyCity(cityId || '');
  return (routes ?? []).filter((r) => {
    // Route ids embed city slugs (e.g. r-chd-shimla); DB rows carry from/to ids.
    const fields = [r?.id, r?.slug, r?.fromId, r?.toId, r?.fromCity, r?.toCity, r?.from, r?.to].map((x) => slugifyCity(String(x ?? '')));
    const hit = (needle: string) =>
      needle !== '' &&
      fields.some((f) => f === needle || f.split('-').includes(needle) || f.includes(needle));
    return hit(idKey) || hit(key);
  }).length;
}

export function guidePublishedForCity(guides: any[], city: string): boolean {
  const key = slugifyCity(city);
  if (!key) return false;
  return (guides ?? []).some((g) => slugifyCity(g?.slug ?? '').includes(key) || slugifyCity(g?.title ?? '').includes(key));
}

export function computeReadiness(signals: LaunchSignals) {
  const checklist = [
    {
      key: 'demand',
      label: `Demand proven (${DEMAND_PROVEN_THRESHOLD}+ searches)`,
      done: signals.demandCount >= DEMAND_PROVEN_THRESHOLD,
      detail: `${signals.demandCount} searches`,
    },
    {
      key: 'routes',
      label: 'Live route serving the city',
      done: signals.routesTouching > 0,
      detail: `${signals.routesTouching} route(s)`,
    },
    {
      key: 'guide',
      label: 'Travel guide published',
      done: signals.guidePublished,
      detail: signals.guidePublished ? 'Guide live' : 'No guide yet',
    },
    {
      key: 'fares',
      label: 'Fare rules confirmed by ops',
      done: !!signals.manual.fareRulesConfirmed,
      detail: signals.manual.fareRulesConfirmed ? 'Confirmed' : 'Manual check',
    },
    {
      key: 'drivers',
      label: 'Driver onboarding drive done',
      done: !!signals.manual.driversOnboarded,
      detail: signals.manual.driversOnboarded ? 'Drivers ready' : 'Manual check',
    },
    {
      key: 'support',
      label: 'Local support staffed',
      done: !!signals.manual.supportStaffed,
      detail: signals.manual.supportStaffed ? 'Staffed' : 'Manual check',
    },
  ];
  const doneCount = checklist.filter((c) => c.done).length;
  return {
    checklist,
    doneCount,
    totalCount: checklist.length,
    readinessPct: Math.round((doneCount / checklist.length) * 100),
    canLaunch: doneCount === checklist.length,
  };
}

/** LIVE is gated: a city cannot go live until every checklist item is green. */
export function launchGate(input: { canLaunch: boolean; targetStatus: string }): { ok: boolean; reason: string } {
  if (input.targetStatus === 'LIVE' && !input.canLaunch) {
    return { ok: false, reason: 'City is not launch-ready yet — complete the checklist first' };
  }
  return { ok: true, reason: 'ok' };
}
