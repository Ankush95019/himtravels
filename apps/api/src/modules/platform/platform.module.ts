import { forwardRef, Module } from '@nestjs/common';
import { BookingsModule } from '../bookings/bookings.module';
import { PlatformController } from './platform.controller';
import { PlatformService } from './platform.service';
import { NotificationsModule } from '../notifications/notifications.module';
import { FlagsModule } from '../flags/flags.module';

@Module({ imports: [NotificationsModule, FlagsModule, forwardRef(() => BookingsModule)], controllers: [PlatformController], providers: [PlatformService], exports: [PlatformService] })
export class PlatformModule {}
