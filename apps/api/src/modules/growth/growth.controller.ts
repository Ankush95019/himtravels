import { Body, Controller, Get, Param, Post, Query, Req, Inject, Delete } from '@nestjs/common';
import { GrowthService } from './growth.service';
import { Public, Roles } from '../../common/auth';
import { AuditService } from '../../common/audit';
import type { PlanInput } from './growth.engine';

@Controller()
export class GrowthController {
  constructor(
    @Inject(GrowthService) private readonly svc: GrowthService,
    @Inject(AuditService) private readonly audit: AuditService,
  ) {}

  // CMS destination guides (Phase 4)
  @Public() @Get('cms/guides') guides() { return this.svc.listGuides(); }
  @Public() @Get('cms/guides/:slug') guide(@Param('slug') slug: string) { return this.svc.getGuide(slug); }
  @Roles('ADMIN') @Delete('cms/guides/:slug') async deleteGuide(@Param('slug') slug: string, @Req() r: any) { const out = this.svc.deleteGuide(slug); this.audit.record({ actorId: r.user?.sub, actorPhone: r.user?.phone, actorRole: r.user?.role, action: 'CMS_GUIDE_DELETE', resourceType: 'cms_guide', resourceId: slug }); return out; }
  @Roles('ADMIN') @Post('cms/guides') async upsertGuide(@Body() b: any, @Req() r: any) { const out = this.svc.createGuide(b); this.audit.record({ actorId: r.user?.sub, actorPhone: r.user?.phone, actorRole: r.user?.role, action: 'CMS_GUIDE_UPSERT', resourceType: 'cms_guide', resourceId: b.slug }); return out; }

  // WhatsApp bot (BSP webhook + Meta verification handshake)
  @Public() @Get('whatsapp/webhook') verify(@Query('hub.mode') mode?: string, @Query('hub.verify_token') token?: string, @Query('hub.challenge') challenge?: string) {
    const expected = process.env.WHATSAPP_VERIFY_TOKEN;
    if (expected && token !== expected) return { ok: false };
    return challenge ? Number(challenge) : { ok: true };
  }
  @Public() @Post('whatsapp/webhook') whatsapp(@Body() b: any) { return this.svc.handleWhatsApp(b); }

  // AI trip planner (curated engine; Claude narration when ANTHROPIC_API_KEY set)
  @Public() @Post('trip-planner/plan') plan(@Body() b: PlanInput) { return this.svc.planTrip(b); }

  // Flight tracking (free-wait until estimated arrival + 60 min)
  @Public() @Get('flights/:flightNo/status') flight(@Param('flightNo') f: string, @Query('date') d?: string, @Query('scheduledArrival') s?: string) { return this.svc.flightStatus(f, d, s); }

  // Demand capture for unserved routes (Phase 5 city-launch radar)
  @Public() @Post('demand/search') demand(@Body() b: any) { return this.svc.logDemand(b); }
  @Roles('ADMIN', 'OPS') @Get('demand/search') demandList() { return this.svc.listDemand(); }
}
