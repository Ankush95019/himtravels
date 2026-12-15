import { Module } from '@nestjs/common';
import { BookingsModule } from '../bookings/bookings.module';
import { PlatformModule } from '../platform/platform.module';
import { GrowthModule } from '../growth/growth.module';
import { SettingsModule } from '../settings/settings.module';
import { AnalyticsController } from './analytics.controller';
import { AnalyticsService } from './analytics.service';

@Module({
  imports: [BookingsModule, PlatformModule, GrowthModule, SettingsModule],
  controllers: [AnalyticsController],
  providers: [AnalyticsService],
})
export class AnalyticsModule {}
