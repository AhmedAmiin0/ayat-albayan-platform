import { foldRepeats } from './fold-repeats';
import type { CrmImportPlan, CrmPlanImportInput, CrmRowContext } from './import-rows.types';
import { readRow } from './read-row';

/**
 * What the import would do with each data row; nothing is written. The preview and the run
 * share this code, so their numbers match (docs/77 «Import»).
 */
export function planImport(input: CrmPlanImportInput): CrmImportPlan {
  const ctx: CrmRowContext = {
    mapping: input.settings.mapping.slice(0, input.header.length),
    country: input.settings.country,
    fields: new Map(input.fields.map((field) => [field.id, field])),
  };
  const read = input.rows.map((cells, i) => readRow(cells, i + 1, ctx));
  const drafts = read.flatMap((r) => (r.kind === 'draft' ? [r.draft] : []));
  return {
    rows: input.rows.length,
    invalid: read.flatMap((r) => (r.kind === 'invalid' ? [r.row] : [])),
    ...foldRepeats(drafts),
  };
}
