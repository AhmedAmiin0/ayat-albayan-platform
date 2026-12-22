import type { CrmImportInvalidReason } from '@ab/shared';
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

const ACADEMY: CrmImportInvalidReason = 'academy_number';

/**
 * GET /crm/contact-imports/:id/invalid.csv (docs/77-crm-contacts-plan): before the run
 * the rows the planner holds back with the saved choices, after it the rows stored as invalid;
 * both list the academy's own numbers, which the import refuses for everyone and the run stores
 * as invalid.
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
      return this.rows.all(record.id, 'held');
    }
    const { plan, rows, matches } = await this.planner.plan(record, settings);
    const own = plan.drafts.flatMap((d) =>
      matches.get(`phone:${d.phone ?? ''}`)?.own_number === true ? [d.row_no] : [],
    );
    const reasons = new Map<number, string>([
      ...plan.invalid.map((r) => [r.row_no, r.reason] as const),
      ...own.map((row_no) => [row_no, ACADEMY] as const),
    ]);
    return rows.flatMap((r) => {
      const reason = reasons.get(r.row_no);
      return reason === undefined ? [] : [{ ...r, state: 'invalid', reason }];
    });
  }
}
