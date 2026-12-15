import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { HealthController } from './health.controller';
import { PricingModule } from './modules/pricing/pricing.module';
import { BookingsModule } from './modules/bookings/bookings.module';
import { PlatformModule } from './modules/platform/platform.module';
import { GrowthModule } from './modules/growth/growth.module';
import { AnalyticsModule } from './modules/analytics/analytics.module';
import { LaunchModule } from './modules/launch/launch.module';
import { FlagsModule } from './modules/flags/flags.module';
import { SettingsModule } from './modules/settings/settings.module';
import { StationsModule } from './modules/stations/stations.module';
import { AuthModule } from './modules/auth/auth.module';
import { PaymentsModule } from './modules/payments/payments.module';
import { PrismaModule } from './prisma/prisma.module';
import { NotificationsModule } from './modules/notifications/notifications.module';
import { AuthGuard } from './common/auth';
import { AuditModule } from './common/audit.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    PrismaModule,
    AuditModule,
    NotificationsModule,
    PricingModule,
    AuthModule,
    PaymentsModule,
    BookingsModule,
    PlatformModule,
    GrowthModule,
    SettingsModule,
    StationsModule,
    AnalyticsModule,
    LaunchModule,
    FlagsModule,
  ],
  controllers: [HealthController],
  providers: [
    { provide: APP_GUARD, useClass: AuthGuard },
  ],
})
export class AppModule {}
