import {
  crmImportSchema,
  crmImportSettingsSchema,
  crmImportStatusSchema,
  crmImportSummarySchema,
  guessTargets,
  type CrmField,
  type CrmImport,
  type CrmImportSettings,
  type CrmImportSummary,
} from '@ab/shared';
import { z } from 'zod';
import { asResponse } from '@/common/http/returns';
import type { CrmImportRecord } from '@/modules/messaging/numbers/crm/contacts/store';

/** The preview's summary, kept beside the choices crm_contacts_import_apply reads. */
const storedSummary = z.object({ summary: crmImportSummarySchema }).transform((s) => s.summary);
const summaryOf = storedSummary.nullable().catch(null);

/** crm_contacts_import_finish's count report; `exists`: the known people the rule «skip» left. */
const finishedTotals = z.object({
  rows: z.number(),
  created: z.number(),
  completed: z.number(),
  replaced: z.number(),
  skipped: z.number(),
  invalid: z.number(),
  no_phone: z.number().default(0),
  exists: z.number().default(0),
});

/** The wizard's choices as stored; null when none were saved yet. */
export const settingsOf = (r: CrmImportRecord): CrmImportSettings | null =>
  crmImportSettingsSchema
    .nullable()
    .catch(null)
    .parse(r.status === 'uploaded' ? null : r.settings);

const ENDED = new Set(['finished', 'failed']);

/**
 * The run's report in the preview's words, a failed run's too (what it did before it stopped);
 * repeated rows are stored as skipped 'repeated', and known people under «skip» as skipped
 * 'exists': they count as existing, as in the preview.
 */
function totalsOf(r: CrmImportRecord, repeated: number): CrmImportSummary | null {
  const t = finishedTotals.safeParse(r.totals);
  if (!ENDED.has(r.status) || !t.success) return null;
  return {
    rows: t.data.rows,
    created: t.data.created,
    existing: t.data.completed + t.data.replaced + t.data.exists,
    skipped: t.data.skipped - repeated - t.data.exists,
    invalid: t.data.invalid,
    repeated,
    no_phone: t.data.no_phone,
  };
}

interface ImportView {
  samples: string[];
  fields: readonly Pick<CrmField, 'id' | 'name'>[];
  repeated: number;
}

/** An import as the wizard reads it: the first row as samples, the mapping guessed. */
export function toImport(r: CrmImportRecord, view: ImportView): CrmImport {
  return asResponse(crmImportSchema, {
    id: r.id,
    file_name: r.file_name,
    status: crmImportStatusSchema.catch('failed').parse(r.status),
    columns: r.columns,
    samples: view.samples,
    guesses: guessTargets(r.columns, view.fields),
    row_count: r.row_count,
    summary: summaryOf.parse(r.settings),
    totals: totalsOf(r, view.repeated),
    rule: settingsOf(r)?.rule ?? null,
    created_at: r.created_at,
    finished_at: r.finished_at,
  });
}
