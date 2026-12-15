import { Body, Controller, Delete, Get, Inject, Param, Patch, Post, Req } from '@nestjs/common';
import { Public, Roles } from '../../common/auth';
import { AuditService } from '../../common/audit';
import { StationsService } from './stations.service';

@Controller()
export class StationsController {
  constructor(
    @Inject(StationsService) private readonly svc: StationsService,
    @Inject(AuditService) private readonly audit: AuditService,
  ) {}

  /** Public: active stations feeding the website search dropdowns. */
  @Public()
  @Get('locations')
  locations() {
    return { data: this.svc.list(true) };
  }

  @Roles('ADMIN', 'OPS')
  @Get('admin/stations')
  list() {
    return { data: this.svc.list(false) };
  }

  @Roles('ADMIN', 'OPS')
  @Post('admin/stations')
  async create(@Body() b: any, @Req() r: any) {
    const rec = this.svc.create(b);
    this.audit.record({ actorId: r.user?.sub, actorPhone: r.user?.phone, actorRole: r.user?.role, action: 'STATION_CREATE', resourceType: 'station', resourceId: rec.id, meta: rec });
    return { data: rec };
  }

  @Roles('ADMIN', 'OPS')
  @Patch('admin/stations/:id')
  async update(@Param('id') id: string, @Body() b: any, @Req() r: any) {
    const rec = this.svc.update(id, b);
    this.audit.record({ actorId: r.user?.sub, actorPhone: r.user?.phone, actorRole: r.user?.role, action: 'STATION_UPDATE', resourceType: 'station', resourceId: id, meta: b });
    return { data: rec };
  }

  @Roles('ADMIN', 'OPS')
  @Delete('admin/stations/:id')
  async remove(@Param('id') id: string, @Req() r: any) {
    const rec = this.svc.remove(id);
    this.audit.record({ actorId: r.user?.sub, actorPhone: r.user?.phone, actorRole: r.user?.role, action: 'STATION_DELETE', resourceType: 'station', resourceId: id });
    return { data: { ...rec, deleted: true } };
  }
}
