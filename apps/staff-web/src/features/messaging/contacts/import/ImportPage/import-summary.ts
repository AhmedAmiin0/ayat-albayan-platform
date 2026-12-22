import type { CrmImportSummary } from '@ab/shared';

/** The summary's counts in the board's order. */
export const CRM_IMPORT_SUMMARY_KEYS: readonly (keyof CrmImportSummary)[] = [
  'rows',
  'created',
  'existing',
  'skipped',
  'invalid',
  'repeated',
  'no_phone',
];
