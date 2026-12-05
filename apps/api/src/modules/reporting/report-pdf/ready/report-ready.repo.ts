import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { rows } from '@/common/db/errors';
import type { TemplateKey } from '@ab/shared';

const READY_KEYS: readonly TemplateKey[] = [
  'report_ready_v2',
  'report_ready_family',
  'report_ready_teacher',
];

/**
 * Which of the newer report templates the CRM / Meta approved (message_templates.status), read
 * per render. Read here, not through the reminders module: that module imports the reports
 * module (a load cycle).
 */
@Injectable()
export class ReportReadyRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  async approved(): Promise<Set<string>> {
    const data = rows(
      await this.db
        .from('message_templates')
        .select('key')
        .in('key', [...READY_KEYS])
        .eq('status', 'approved'),
    );
    return new Set(data.map((r) => r.key));
  }
}
