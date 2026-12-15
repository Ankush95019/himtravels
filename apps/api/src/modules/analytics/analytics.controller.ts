import { Controller, Get, Inject } from '@nestjs/common';
import { Roles } from '../../common/auth';
import { AnalyticsService } from './analytics.service';

@Controller('admin/analytics')
export class AnalyticsController {
  constructor(@Inject(AnalyticsService) private readonly svc: AnalyticsService) {}

  // Revenue figures are ADMIN-only (OPS keeps tickets/payouts surfaces).
  @Roles('ADMIN')
  @Get('overview')
  overview() {
    return this.svc.overview();
  }
}
