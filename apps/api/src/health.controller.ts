import { Controller, Get, Inject } from '@nestjs/common';
import { PrismaService } from './prisma/prisma.service';
import { Public } from './common/auth';

@Controller()
export class HealthController {
  constructor(@Inject(PrismaService) private readonly prisma: PrismaService) {}

  @Public()
  @Get('health')
  health() {
    return {
      ok: true,
      service: 'giricab-api',
      ts: new Date().toISOString(),
    };
  }

  @Public()
  @Get('health/ready')
  ready() {
    return {
      ok: true,
      checks: {
        db: this.prisma.enabled ? 'connected' : 'in-memory (DATABASE_URL not set)',
        redis: 'not-wired',
      },
      ts: new Date().toISOString(),
    };
  }
}
