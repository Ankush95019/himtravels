import { Body, Controller, Get, Inject, Param, Patch, Post, Query, Req } from '@nestjs/common';
import { Public, Roles } from '../../common/auth';
import { AuditService } from '../../common/audit';
import { FlagsService } from './flags.service';

@Controller()
export class FlagsController {
  constructor(
    @Inject(FlagsService) private readonly svc: FlagsService,
    @Inject(AuditService) private readonly audit: AuditService,
  ) {}

  /** Public: effective flag map for clients; optional ?phone= buckets partial rollouts. */
  @Public()
  @Get('flags')
  evaluateAll(@Query('phone') phone?: string) {
    return this.svc.evaluateAll(phone);
  }

  @Roles('ADMIN', 'OPS')
  @Get('admin/flags')
  list() {
    return this.svc.listFlags();
  }

  @Roles('ADMIN')
  @Post('admin/flags')
  async create(@Body() b: any, @Req() r: any) {
    const out = this.svc.createFlag(b);
    this.audit.record({ actorId: r.user?.sub, actorPhone: r.user?.phone, actorRole: r.user?.role, action: 'FLAG_CREATE', resourceType: 'feature_flag', resourceId: b?.key, meta: b });
    return out;
  }

  @Roles('ADMIN', 'OPS')
  @Patch('admin/flags/:key')
  async update(@Param('key') key: string, @Body() b: any, @Req() r: any) {
    const out = this.svc.updateFlag(key, b);
    this.audit.record({ actorId: r.user?.sub, actorPhone: r.user?.phone, actorRole: r.user?.role, action: 'FLAG_UPDATE', resourceType: 'feature_flag', resourceId: key, meta: b });
    return out;
  }
}
