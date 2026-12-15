import { Module } from '@nestjs/common';
import { GrowthModule } from '../growth/growth.module';
import { PricingModule } from '../pricing/pricing.module';
import { LaunchController } from './launch.controller';
import { LaunchService } from './launch.service';

@Module({
  imports: [GrowthModule, PricingModule],
  controllers: [LaunchController],
  providers: [LaunchService],
})
export class LaunchModule {}
