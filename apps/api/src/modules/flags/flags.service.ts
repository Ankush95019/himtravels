import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { normalizePhoneKey } from '../platform/platform.engine';
import {
  clampRollout,
  evaluateFlag,
  FLAG_AUDIENCES,
  normalizeFlagKey,
  type FeatureFlag,
  type FlagAudience,
  type FlagContext,
} from './flags.engine';

const SEED: Omit<FeatureFlag, 'updatedAt'>[] = [
  { key: 'empty_leg_deals', description: 'Empty-leg deal listings, banners and nav entry', enabled: true, rolloutPct: 100, audience: 'ALL' },
  { key: 'seat_sharing', description: 'Per-seat hill departures and nav entry', enabled: true, rolloutPct: 100, audience: 'ALL' },
  { key: 'care_ride', description: 'Care Ride assisted bookings and nav entry', enabled: true, rolloutPct: 100, audience: 'ALL' },
  { key: 'referrals', description: 'Referral codes and inviter/welcome wallet rewards', enabled: true, rolloutPct: 100, audience: 'CUSTOMERS' },
  { key: 'whatsapp_booking', description: 'WhatsApp fare bot and booking entry points', enabled: true, rolloutPct: 100, audience: 'ALL' },
  { key: 'trip_planner_ai', description: 'AI itinerary planner (needs ANTHROPIC_API_KEY)', enabled: true, rolloutPct: 0, audience: 'ALL' },
];

@Injectable()
export class FlagsService {
  private flags = new Map<string, FeatureFlag>();

  constructor() {
    for (const f of SEED) {
      this.flags.set(f.key, { ...f, updatedAt: new Date().toISOString() });
    }
  }

  isEnabled(key: string, ctx: FlagContext = {}): boolean {
    return evaluateFlag(this.flags.get(normalizeFlagKey(key)), ctx).enabled;
  }

  evaluate(key: string, ctx: FlagContext = {}) {
    const flag = this.flags.get(normalizeFlagKey(key));
    const result = evaluateFlag(flag, ctx);
    return { key: normalizeFlagKey(key), enabled: result.enabled, reason: result.reason, flag: flag ?? null };
  }

  /** Public evaluation map for clients (web header etc.). Phone buckets partial rollouts. */
  evaluateAll(phone?: string) {
    const subject = phone ? normalizePhoneKey(phone) || undefined : undefined;
    const flags: Record<string, boolean> = {};
    for (const f of this.flags.values()) {
      flags[f.key] = evaluateFlag(f, { subject }).enabled;
    }
    return { data: { flags, subject: subject ?? null } };
  }

  listFlags() {
    return { data: [...this.flags.values()].sort((a, b) => a.key.localeCompare(b.key)) };
  }

  createFlag(body: any) {
    const key = normalizeFlagKey(body?.key || '');
    if (!key) throw new BadRequestException('key is required');
    if (this.flags.has(key)) throw new BadRequestException('A flag with this key already exists');
    const audience = this.audience(body?.audience);
    const rec: FeatureFlag = {
      key,
      description: String(body?.description || ''),
      enabled: body?.enabled !== undefined ? !!body.enabled : true,
      rolloutPct: body?.rolloutPct !== undefined ? clampRollout(body.rolloutPct) : 100,
      audience,
      updatedAt: new Date().toISOString(),
    };
    this.flags.set(key, rec);
    return { data: rec };
  }

  updateFlag(keyParam: string, body: any) {
    const rec = this.flags.get(normalizeFlagKey(keyParam));
    if (!rec) throw new NotFoundException('Flag not found');
    if (body?.enabled !== undefined) rec.enabled = !!body.enabled;
    if (body?.rolloutPct !== undefined) rec.rolloutPct = clampRollout(body.rolloutPct);
    if (body?.audience !== undefined) rec.audience = this.audience(body.audience);
    if (body?.description !== undefined) rec.description = String(body.description);
    rec.updatedAt = new Date().toISOString();
    return { data: rec };
  }

  private audience(v: any): FlagAudience {
    if (v === undefined || v === null || v === '') return 'ALL';
    const a = String(v).toUpperCase() as FlagAudience;
    if (!FLAG_AUDIENCES.includes(a)) throw new BadRequestException(`audience must be one of ${FLAG_AUDIENCES.join(', ')}`);
    return a;
  }
}
