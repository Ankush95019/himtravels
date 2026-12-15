import { BadRequestException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { GrowthService } from '../growth/growth.service';
import { PricingService } from '../pricing/pricing.service';
import {
  cityDemandCount,
  computeReadiness,
  guidePublishedForCity,
  launchGate,
  routesTouchingCity,
  slugifyCity,
  type LaunchManualChecks,
  type LaunchSignals,
  type LaunchStatus,
} from './launch.engine';

interface LaunchRecord {
  city: string;
  cityId?: string;
  status: LaunchStatus;
  manual: LaunchManualChecks;
  createdAt: string;
  updatedAt: string;
}

const STATUSES: LaunchStatus[] = ['CANDIDATE', 'PREPARING', 'LIVE', 'PAUSED'];

@Injectable()
export class LaunchService {
  private launches = new Map<string, LaunchRecord>();

  constructor(
    @Inject(GrowthService) private readonly growth: GrowthService,
    @Inject(PricingService) private readonly pricing: PricingService,
  ) {}

  private signals(rec: LaunchRecord): LaunchSignals {
    const demand: any[] = (this.growth.listDemand() as any)?.data ?? [];
    const guides: any[] = (this.growth.listGuides() as any)?.data ?? [];
    const routes: any[] = this.pricing.listRoutes() ?? [];
    return {
      demandCount: cityDemandCount(demand, rec.city),
      routesTouching: routesTouchingCity(routes, rec.city, rec.cityId),
      guidePublished: guidePublishedForCity(guides, rec.city),
      manual: rec.manual,
    };
  }

  private present(rec: LaunchRecord) {
    const signals = this.signals(rec);
    const readiness = computeReadiness(signals);
    return {
      city: rec.city,
      cityId: rec.cityId,
      status: rec.status,
      manual: rec.manual,
      createdAt: rec.createdAt,
      updatedAt: rec.updatedAt,
      demandCount: signals.demandCount,
      routesTouching: signals.routesTouching,
      guidePublished: signals.guidePublished,
      checklist: readiness.checklist,
      doneCount: readiness.doneCount,
      totalCount: readiness.totalCount,
      readinessPct: readiness.readinessPct,
      canLaunch: readiness.canLaunch,
    };
  }

  listLaunches() {
    return { data: [...this.launches.values()].map((r) => this.present(r)).sort((a, b) => b.readinessPct - a.readinessPct) };
  }

  createLaunch(body: any) {
    const city = String(body?.city || '').trim();
    if (!city) throw new BadRequestException('city is required');
    const key = slugifyCity(city);
    if (this.launches.has(key)) throw new BadRequestException('A launch candidate for this city already exists');
    const now = new Date().toISOString();
    const rec: LaunchRecord = {
      city,
      cityId: body?.cityId ? String(body.cityId) : undefined,
      status: 'CANDIDATE',
      manual: { fareRulesConfirmed: false, driversOnboarded: false, supportStaffed: false },
      createdAt: now,
      updatedAt: now,
    };
    this.launches.set(key, rec);
    return { data: this.present(rec) };
  }

  updateLaunch(cityParam: string, body: any) {
    const rec = this.launches.get(slugifyCity(cityParam));
    if (!rec) throw new NotFoundException('City launch candidate not found');
    if (body?.manual && typeof body.manual === 'object') {
      for (const k of ['fareRulesConfirmed', 'driversOnboarded', 'supportStaffed'] as const) {
        if (typeof body.manual[k] === 'boolean') rec.manual[k] = body.manual[k];
      }
    }
    if (body?.status !== undefined) {
      const target = String(body.status).toUpperCase() as LaunchStatus;
      if (!STATUSES.includes(target)) throw new BadRequestException(`status must be one of ${STATUSES.join(', ')}`);
      const gate = launchGate({ canLaunch: this.present(rec).canLaunch, targetStatus: target });
      if (!gate.ok) throw new BadRequestException(gate.reason);
      rec.status = target;
    }
    rec.updatedAt = new Date().toISOString();
    return { data: this.present(rec) };
  }
}
