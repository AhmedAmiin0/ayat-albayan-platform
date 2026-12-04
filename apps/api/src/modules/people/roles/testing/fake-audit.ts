import type { AuditEntry } from '@/common/audit/audit.service';

/** AuditService stand-in: keeps the rows it was asked to write. */
export class FakeAudit {
  rows: AuditEntry[] = [];

  async record(entry: AuditEntry): Promise<void> {
    this.rows.push(entry);
  }
}
