import { forwardRef, Module } from '@nestjs/common';
import { BookingsController } from './bookings.controller';
import { AdminFleetController } from './admin-fleet.controller';
import { BookingsService } from './bookings.service';
import { PricingModule } from '../pricing/pricing.module';
import { PaymentsModule } from '../payments/payments.module';
import { PlatformModule } from '../platform/platform.module';

@Module({
  imports: [PricingModule, PaymentsModule, forwardRef(() => PlatformModule)],
  controllers: [BookingsController, AdminFleetController],
  providers: [BookingsService],
  exports: [BookingsService],
})
export class BookingsModule {}
