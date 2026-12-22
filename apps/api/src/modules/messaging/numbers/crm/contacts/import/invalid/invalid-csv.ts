import { crmImportInvalidReasonSchema, crmImportListedSkipSchema } from '@ab/shared';
import { ar } from '@/common/infra/i18n/server-text';
import { safeText, toCsv } from '@/modules/reporting/exports';
import type { CrmImportRowRecord } from '@/modules/messaging/numbers/crm/contacts/store';

/**
 * «+» and digits only: no formula can run from it, so it is written as-is like every E.164 phone
 * of the exports (docs/11 §9) and a re-import reads the same number with its «+».
 */
const PHONE_CELL = /^\+[0-9]{1,20}$/;

const cellOf = (cell: string): string => (PHONE_CELL.test(cell) ? cell : safeText(cell));

const skipOf = (reason: string | null): string => {
  const skip = crmImportListedSkipSchema.safeParse(reason);
  return skip.success ? ar.crm.contacts.api.skipReasons[skip.data] : (reason ?? '');
};

const reasonOf = (reason: string | null): string => {
  const known = crmImportInvalidReasonSchema.safeParse(reason);
  return known.success ? ar.crm.contacts.api.invalidReasons[known.data] : skipOf(reason);
};

/**
 * The invalid-rows download: each held-back row (and each academy number the import refuses)
 * with its original cells and why, every typed cell
 * escaped against formulas (safeText: a leading = + - @ gets an apostrophe) except a phone.
 */
export function invalidCsv(columns: readonly string[], rows: readonly CrmImportRowRecord[]) {
  return toCsv([
    [...columns.map(cellOf), ar.crm.contacts.api.invalidReasonColumn],
    ...rows.map((r) => [...r.cells.map(cellOf), reasonOf(r.reason)]),
  ]);
}
