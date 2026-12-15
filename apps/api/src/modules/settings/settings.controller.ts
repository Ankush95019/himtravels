import { Body, Controller, Get, Inject, Patch, Req } from '@nestjs/common';
import { Public, Roles } from '../../common/auth';
import { AuditService } from '../../common/audit';
import { SettingsService } from './settings.service';
import { sanitizeSettingsPatch } from './settings.engine';

@Controller()
export class SettingsController {
  constructor(
    @Inject(SettingsService) private readonly svc: SettingsService,
    @Inject(AuditService) private readonly audit: AuditService,
  ) {}

  /** Public site-control state consumed by the web app (fail-open defaults client-side). */
  @Public()
  @Get('settings/public')
  publicSettings() {
    return { data: this.svc.getPublicSettings() };
  }

  @Roles('ADMIN', 'OPS')
  @Get('admin/settings')
  list() {
    return { data: this.svc.getSettings() };
  }

  @Roles('ADMIN', 'OPS')
  @Patch('admin/settings')
  async update(@Body() b: any, @Req() r: any) {
    const clean = sanitizeSettingsPatch(b);
    const out = this.svc.update(clean);
    this.audit.record({
      actorId: r.user?.sub,
      actorPhone: r.user?.phone,
      actorRole: r.user?.role,
      action: 'SETTINGS_UPDATE',
      resourceType: 'site_settings',
      resourceId: 'site',
      meta: clean,
    });
    return { data: out };
  }
}
