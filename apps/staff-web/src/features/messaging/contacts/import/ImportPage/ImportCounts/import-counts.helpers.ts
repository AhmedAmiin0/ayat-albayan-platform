import type { CrmImportRule, CrmImportSummary } from '@ab/shared';
import { t } from '@ab/web-kit';
import { CRM_IMPORT_SUMMARY_KEYS } from '@/features/messaging/contacts/import/ImportPage/import-summary';

const S = t.crm.contacts.web.import;

const labelOf = (key: keyof CrmImportSummary, rule: CrmImportRule | undefined): string =>
  key === 'existing' && rule !== undefined ? S.existingRule[rule] : S.counts[key];

/** The counts in the board's order, «existing» naming what its rule does to those rows. */
export const countLines = (summary: CrmImportSummary, rule?: CrmImportRule) =>
  CRM_IMPORT_SUMMARY_KEYS.map((key) => ({
    key,
    label: labelOf(key, rule),
    count: summary[key],
  }));
