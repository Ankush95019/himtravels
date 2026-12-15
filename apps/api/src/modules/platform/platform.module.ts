import { Module } from '@nestjs/common';
import { PlatformController } from './platform.controller';
import { PlatformService } from './platform.service';
import { NotificationsModule } from '../notifications/notifications.module';
import { FlagsModule } from '../flags/flags.module';

@Module({ imports: [NotificationsModule, FlagsModule], controllers: [PlatformController], providers: [PlatformService], exports: [PlatformService] })
export class PlatformModule {}
