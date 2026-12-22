import { planImport, type CrmImportPlan, type CrmImportSettings } from '@ab/shared';
import { Injectable } from '@nestjs/common';
import {
  CrmFieldsRepo,
  CrmImportRowsRepo,
  CrmImportsRepo,
  type CrmImportRecord,
} from '@/modules/messaging/numbers/crm/contacts/store';
import type { CrmPlanned } from './import.types';

const keysOf = (plan: CrmImportPlan) => ({
  phones: plan.drafts.flatMap((d) => (d.phone === null ? [] : [d.phone])),
  handles: plan.drafts.flatMap((d) => d.handles),
});

/**
 * The one code path the preview and the run share (docs/77-crm-contacts-plan «Import»): the
 * stored rows through planImport with the live fields, then what the platform holds for their
 * numbers and handles, for the import's creator (the job runs as nobody). Nothing is written.
 */
@Injectable()
export class CrmImportPlanner {
  constructor(
    private readonly imports: CrmImportsRepo,
    private readonly rows: CrmImportRowsRepo,
    private readonly fields: CrmFieldsRepo,
  ) {}

  async plan(record: CrmImportRecord, settings: CrmImportSettings): Promise<CrmPlanned> {
    const [rows, fields] = await Promise.all([this.rows.all(record.id), this.fields.all()]);
    const plan = planImport({
      header: record.columns,
      rows: rows.map((r) => r.cells),
      settings,
      fields: fields.filter((f) => f.archived_at === null),
    });
    const matches = await this.imports.match({ ...keysOf(plan), by: record.created_by });
    return { record, settings, plan, rows, matches };
  }
}
