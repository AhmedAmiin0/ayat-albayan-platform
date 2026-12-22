import type { CrmImportSummary } from '@ab/shared';
import { t } from '@ab/mobile-kit';

/** The board's order of the review and of the run's report (same keys, so the numbers match). */
const KEYS = [
  'rows',
  'created',
  'existing',
  'skipped',
  'invalid',
  'repeated',
] as const satisfies readonly (keyof CrmImportSummary)[];

export const summaryLines = (s: CrmImportSummary | null) =>
  s === null
    ? []
    : KEYS.map((key) => ({
        key,
        label: t.crm.contacts.phone.import.summary[key],
        n: String(s[key]),
      }));
