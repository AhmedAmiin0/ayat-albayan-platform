import { Injectable } from '@nestjs/common';
import type { AuthUser } from '@/common/auth/verify-token';
import {
  CrmImportRowsRepo,
  type CrmImportRecord,
  type CrmImportRowRecord,
} from '@/modules/messaging/numbers/crm/contacts/store';
import { CrmImportFilesService } from '@/modules/messaging/numbers/crm/contacts/import/crm-import-files.service';
import { CrmImportPlanner } from '@/modules/messaging/numbers/crm/contacts/import/crm-import.planner';
import { settingsOf } from '@/modules/messaging/numbers/crm/contacts/import/rows';
import { invalidCsv } from './invalid-csv';

/**
 * GET /crm/contact-imports/:id/invalid.csv (docs/77-crm-contacts-review 2.13): before the run
 * the rows the planner holds back with the saved choices, after it the rows stored as invalid.
 */
@Injectable()
export class CrmImportInvalidService {
  constructor(
    private readonly files: CrmImportFilesService,
    private readonly planner: CrmImportPlanner,
    private readonly rows: CrmImportRowsRepo,
  ) {}

  async file(id: string, user: AuthUser): Promise<{ filename: string; csv: string }> {
    const record = await this.files.record(id, user);
    const held = await this.held(record);
    return { filename: `contacts-import-${id}-invalid.csv`, csv: invalidCsv(record.columns, held) };
  }

  private async held(record: CrmImportRecord): Promise<CrmImportRowRecord[]> {
    const settings = settingsOf(record);
    if (record.status !== 'previewed' || settings === null) {
      return this.rows.all(record.id, 'invalid');
    }
    const { plan, rows } = await this.planner.plan(record, settings);
    const reasons = new Map(plan.invalid.map((r) => [r.row_no, r.reason]));
    return rows.flatMap((r) => {
      const reason = reasons.get(r.row_no);
      return reason === undefined ? [] : [{ ...r, state: 'invalid', reason }];
    });
  }
}
