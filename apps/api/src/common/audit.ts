import { Inject, Injectable, Logger, Optional } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

export interface AuditEntry {
  id: string;
  at: string;
  actorId: string | null;
  actorPhone: string | null;
  actorRole: string | null;
  action: string;
  resourceType: string;
  resourceId: string | null;
  meta?: Record<string, any>;
}

@Injectable()
export class AuditService {
  private readonly logger = new Logger(AuditService.name);
  private readonly entries: AuditEntry[] = [];

  constructor(@Optional() @Inject(PrismaService) private readonly prisma: PrismaService | null = null) {}

  record(entry: Omit<AuditEntry, 'id' | 'at'>) {
    const full: AuditEntry = {
      id: `aud_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      at: new Date().toISOString(),
      ...entry,
    };
    this.entries.unshift(full);
    if (this.entries.length > 1000) this.entries.length = 1000;
    this.logger.log(`[AUDIT] ${full.action} ${full.resourceType}:${full.resourceId || '-'} actor=${full.actorPhone || full.actorId || 'system'} role=${full.actorRole || '-'}${full.meta ? ' meta=' + JSON.stringify(full.meta) : ''}`);
    // Persist to AuditLog when the DB is enabled (fire-and-forget; never breaks the request path).
    void this.persist(full);
    return full;
  }

  private actorTypeFor(role: string | null): string {
    if (role === 'ADMIN' || role === 'OPS') return 'ADMIN';
    if (role === 'DRIVER') return 'DRIVER';
    if (role === 'CUSTOMER') return 'CUSTOMER';
    return 'SYSTEM';
  }

  private async persist(entry: AuditEntry) {
    try {
      const client: any = (this.prisma as any)?.enabled ? (this.prisma as any).client : null;
      if (!client?.auditLog) return;
      await client.auditLog.create({
        data: {
          actorId: null,
          actorType: this.actorTypeFor(entry.actorRole),
          action: entry.action,
          entityType: entry.resourceType,
          entityId: String(entry.resourceId || '-'),
          after: { actorId: entry.actorId, actorPhone: entry.actorPhone, actorRole: entry.actorRole, meta: entry.meta ?? null },
        },
      });
    } catch (err: any) {
      this.logger.warn(`[AUDIT] DB persist failed (in-memory copy kept): ${err?.message || err}`);
    }
  }

  async list(limit = 100) {
    return this.entries.slice(0, limit);
  }
}
