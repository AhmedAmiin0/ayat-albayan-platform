import type { Json } from '@ab/db';
import { Injectable } from '@nestjs/common';
import { AuditRepo } from './audit.repo';

export interface AuditEntry {
  /** auth.users id of the acting user; null for system jobs. */
  actorId: string | null;
  /** Table / aggregate name, e.g. 'students', 'leads'. */
  entity: string;
  entityId: string;
  /** Verb, e.g. 'status_change', 'merge', 'payment_recorded', 'report_edit'. */
  action: string;
  before?: Json;
  after?: Json;
}

/** Append-only audit trail (R-NFR-03). Throws if the row cannot be written. */
@Injectable()
export class AuditService {
  constructor(private readonly repo: AuditRepo) {}

  async record(entry: AuditEntry): Promise<void> {
    await this.repo.insert({
      actor_id: entry.actorId,
      entity: entry.entity,
      entity_id: entry.entityId,
      action: entry.action,
      before: entry.before ?? null,
      after: entry.after ?? null,
    });
  }
}
