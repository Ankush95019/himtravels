import { Body, Controller, Get, Inject, Param, Patch, Req } from '@nestjs/common';
import { Roles } from '../../common/auth';
import { AuditService } from '../../common/audit';
import { AuthService } from './auth.service';

/** Admin customer management: list registered customers, block/unblock. */
@Controller()
export class AuthAdminController {
  constructor(
    @Inject(AuthService) private readonly auth: AuthService,
    @Inject(AuditService) private readonly audit: AuditService,
  ) {}

  @Roles('ADMIN', 'OPS')
  @Get('admin/customers')
  async list() {
    return { data: await this.auth.listUsersAdmin() };
  }

  @Roles('ADMIN', 'OPS')
  @Patch('admin/customers/:id')
  async setBlocked(@Param('id') id: string, @Body() b: any, @Req() r: any) {
    const blocked = b?.blocked === true;
    const user = await this.auth.setUserBlocked(id, blocked);
    this.audit.record({
      actorId: r.user?.sub,
      actorPhone: r.user?.phone,
      actorRole: r.user?.role,
      action: blocked ? 'CUSTOMER_BLOCK' : 'CUSTOMER_UNBLOCK',
      resourceType: 'customer',
      resourceId: id,
    });
    return { data: user };
  }
}
