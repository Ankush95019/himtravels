import { Body, Controller, Delete, Get, Inject, Param, Patch, Post, Req } from '@nestjs/common';
import { Roles } from '../../common/auth';
import { AuditService } from '../../common/audit';
import { BookingsService } from './bookings.service';

/** Admin fleet management: driver roster create / update / delete. */
@Controller()
export class AdminFleetController {
  constructor(
    @Inject(BookingsService) private readonly svc: BookingsService,
    @Inject(AuditService) private readonly audit: AuditService,
  ) {}

  @Roles('ADMIN', 'OPS')
  @Get('admin/drivers')
  list() {
    return { data: this.svc.listDriversAdmin() };
  }

  @Roles('ADMIN', 'OPS')
  @Post('admin/drivers')
  async create(@Body() b: any, @Req() r: any) {
    const rec = this.svc.createDriver(b);
    this.audit.record({ actorId: r.user?.sub, actorPhone: r.user?.phone, actorRole: r.user?.role, action: 'DRIVER_CREATE', resourceType: 'driver', resourceId: rec.id, meta: rec });
    return { data: rec };
  }

  @Roles('ADMIN', 'OPS')
  @Patch('admin/drivers/:id')
  async update(@Param('id') id: string, @Body() b: any, @Req() r: any) {
    const rec = this.svc.updateDriver(id, b);
    this.audit.record({ actorId: r.user?.sub, actorPhone: r.user?.phone, actorRole: r.user?.role, action: 'DRIVER_UPDATE', resourceType: 'driver', resourceId: id, meta: b });
    return { data: rec };
  }

  @Roles('ADMIN', 'OPS')
  @Delete('admin/drivers/:id')
  async remove(@Param('id') id: string, @Req() r: any) {
    const rec = this.svc.deleteDriver(id);
    this.audit.record({ actorId: r.user?.sub, actorPhone: r.user?.phone, actorRole: r.user?.role, action: 'DRIVER_DELETE', resourceType: 'driver', resourceId: id });
    return { data: { ...rec, deleted: true } };
  }
}
