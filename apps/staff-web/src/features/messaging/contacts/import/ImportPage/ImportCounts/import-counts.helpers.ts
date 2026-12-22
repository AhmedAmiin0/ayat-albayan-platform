import type { CrmImportSummary } from '@ab/shared';
import { t } from '@ab/web-kit';
import { CRM_IMPORT_SUMMARY_KEYS } from '@/features/messaging/contacts/import/ImportPage/import-summary';

const S = t.crm.contacts.web.import;

const labelOf = (key: keyof CrmImportSummary, existingLabel: string | undefined): string =>
  key === 'existing' ? (existingLabel ?? S.counts.existing) : S.counts[key];

/** The counts in the board's order, «existing» naming what its rule does to those rows. */
export const countLines = (summary: CrmImportSummary, existingLabel?: string) =>
  CRM_IMPORT_SUMMARY_KEYS.map((key) => ({
    key,
    label: labelOf(key, existingLabel),
    count: summary[key],
  }));
