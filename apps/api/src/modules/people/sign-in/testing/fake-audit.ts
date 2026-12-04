import type { AuditEntry, AuditService } from '@/common/audit/audit.service';

export class FakeAudit {
  readonly entries: AuditEntry[] = [];

  async record(entry: AuditEntry): Promise<void> {
    this.entries.push(entry);
  }

  asPort(): AuditService {
    return this as unknown as AuditService;
  }
}
