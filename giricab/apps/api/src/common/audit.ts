import { Injectable, Logger } from '@nestjs/common';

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

  record(entry: Omit<AuditEntry, 'id' | 'at'>) {
    const full: AuditEntry = {
      id: `aud_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      at: new Date().toISOString(),
      ...entry,
    };
    this.entries.unshift(full);
    if (this.entries.length > 1000) this.entries.length = 1000;
    this.logger.log(`[AUDIT] ${full.action} ${full.resourceType}:${full.resourceId || '-'} actor=${full.actorPhone || full.actorId || 'system'} role=${full.actorRole || '-'}${full.meta ? ' meta=' + JSON.stringify(full.meta) : ''}`);
    // TODO: persist to AuditLog table when DB is enabled (map to existing Prisma AuditLog model).
    return full;
  }

  async list(limit = 100) {
    return this.entries.slice(0, limit);
  }
}
