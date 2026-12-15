import { Body, Controller, Get, Inject, Param, Patch, Post, Req } from '@nestjs/common';
import { Roles } from '../../common/auth';
import { AuditService } from '../../common/audit';
import { LaunchService } from './launch.service';

@Controller('admin/city-launches')
export class LaunchController {
  constructor(
    @Inject(LaunchService) private readonly svc: LaunchService,
    @Inject(AuditService) private readonly audit: AuditService,
  ) {}

  @Roles('ADMIN', 'OPS')
  @Get()
  list() {
    return this.svc.listLaunches();
  }

  @Roles('ADMIN')
  @Post()
  async create(@Body() b: any, @Req() r: any) {
    const out = this.svc.createLaunch(b);
    this.audit.record({ actorId: r.user?.sub, actorPhone: r.user?.phone, actorRole: r.user?.role, action: 'CITY_LAUNCH_CREATE', resourceType: 'city_launch', resourceId: b?.city, meta: { cityId: b?.cityId } });
    return out;
  }

  @Roles('ADMIN', 'OPS')
  @Patch(':city')
  async update(@Param('city') city: string, @Body() b: any, @Req() r: any) {
    const out = this.svc.updateLaunch(city, b);
    this.audit.record({ actorId: r.user?.sub, actorPhone: r.user?.phone, actorRole: r.user?.role, action: 'CITY_LAUNCH_UPDATE', resourceType: 'city_launch', resourceId: city, meta: b });
    return out;
  }
}
