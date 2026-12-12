import { Controller, Get, Inject, Query } from '@nestjs/common';
import { AuditService } from './audit';
import { Roles } from './auth';

@Controller('admin')
export class AdminAuditController {
  constructor(@Inject(AuditService) private readonly audit: AuditService) {}

  @Roles('ADMIN', 'OPS')
  @Get('audit')
  async list(@Query('limit') limit?: string) {
    const n = Math.min(Math.max(parseInt(limit || '100', 10) || 100, 1), 500);
    return { ok: true, data: await this.audit.list(n) };
  }
}
