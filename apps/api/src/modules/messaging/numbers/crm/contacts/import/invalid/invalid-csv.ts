import { crmImportInvalidReasonSchema } from '@ab/shared';
import { ar } from '@/common/infra/i18n/server-text';
import { safeText, toCsv } from '@/modules/reporting/exports';
import type { CrmImportRowRecord } from '@/modules/messaging/numbers/crm/contacts/store';

/**
 * «+» and digits only: no formula can run from it, so it is written as-is like every E.164 phone
 * of the exports (docs/11 §9) and a re-import reads the same number with its «+».
 */
const PHONE_CELL = /^\+[0-9]{1,20}$/;

const cellOf = (cell: string): string => (PHONE_CELL.test(cell) ? cell : safeText(cell));

const reasonOf = (reason: string | null): string => {
  const known = crmImportInvalidReasonSchema.safeParse(reason);
  return known.success ? ar.crm.contacts.api.invalidReasons[known.data] : (reason ?? '');
};

/**
 * The invalid-rows download: each held-back row (an academy number the import refuses too)
 * with its original cells and why, every typed cell
 * escaped against formulas (safeText: a leading = + - @ gets an apostrophe) except a phone.
 */
export function invalidCsv(columns: readonly string[], rows: readonly CrmImportRowRecord[]) {
  return toCsv([
    [...columns.map(cellOf), ar.crm.contacts.api.invalidReasonColumn],
    ...rows.map((r) => [...r.cells.map(cellOf), reasonOf(r.reason)]),
  ]);
}
