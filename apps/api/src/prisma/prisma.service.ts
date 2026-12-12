import { Injectable, OnModuleInit, OnModuleDestroy, Logger } from '@nestjs/common';

@Injectable()
export class PrismaService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(PrismaService.name);
  // Lazy-loaded PrismaClient to avoid hard crash when DATABASE_URL is not set.
  public client: any = null;
  public enabled = false;

  async onModuleInit() {
    const url = process.env.DATABASE_URL;
    if (!url) {
      this.logger.warn('DATABASE_URL not set — running in in-memory mode (no DB persistence).');
      return;
    }
    try {
      // Dynamic import so the app can still boot without a generated client in some environments.
      const { PrismaClient } = await import('@prisma/client');
      this.client = new PrismaClient({
        log: process.env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
      });
      await this.client.$connect();
      this.enabled = true;
      this.logger.log('Connected to PostgreSQL via Prisma.');
    } catch (err: any) {
      this.logger.error(`Prisma connection failed (${err?.message || err}). Falling back to in-memory mode.`);
      this.client = null;
      this.enabled = false;
    }
  }

  async onModuleDestroy() {
    if (this.client) {
      await this.client.$disconnect().catch(() => undefined);
    }
  }
}
