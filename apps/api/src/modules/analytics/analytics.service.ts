import { Inject, Injectable, Optional } from '@nestjs/common';
import { BookingsService } from '../bookings/bookings.service';
import { PlatformService } from '../platform/platform.service';
import { GrowthService } from '../growth/growth.service';
import { buildAnalyticsOverview } from './analytics.engine';
import { SettingsService } from '../settings/settings.service';

@Injectable()
export class AnalyticsService {
  constructor(
    @Inject(BookingsService) private readonly bookingsSvc: BookingsService,
    @Inject(PlatformService) private readonly platformSvc: PlatformService,
    @Inject(GrowthService) private readonly growthSvc: GrowthService,
    @Optional() @Inject(SettingsService) private readonly settingsSvc: SettingsService | null = null,
  ) {}

  async overview() {
    const [bookingsRes, driversRes] = await Promise.all([
      this.bookingsSvc.list(),
      this.bookingsSvc.listDrivers(),
    ]);
    const demandRes: any = this.growthSvc.listDemand();
    const ticketsRes: any = this.platformSvc.listTickets();
    const payoutsRes: any = this.platformSvc.listPayouts();
    const legsRes: any = this.platformSvc.listEmptyLegs();

    const data = buildAnalyticsOverview({
      commissionPct: this.settingsSvc?.getSettings().commissionPercent,
      bookings: bookingsRes?.data ?? [],
      drivers: driversRes?.data ?? [],
      demand: demandRes?.data ?? [],
      tickets: ticketsRes?.data ?? [],
      payouts: payoutsRes?.data ?? [],
      emptyLegsLive: Array.isArray(legsRes?.data) ? legsRes.data.length : 0,
    });
    return { data };
  }
}
