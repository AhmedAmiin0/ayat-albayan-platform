import { crmImportRuleSchema, type CrmImportSummary } from '@ab/shared';
import { t } from '@ab/mobile-kit';

const I = t.crm.contacts.phone.import;

/** The board's order of the review and of the run's report (same keys, so the numbers match). */
const KEYS = [
  'rows',
  'created',
  'existing',
  'skipped',
  'invalid',
  'repeated',
  'no_phone',
] as const satisfies readonly (keyof CrmImportSummary)[];

type Key = (typeof KEYS)[number];

/** Rows with no number are named only when there are some: they lose their note and owner. */
const shown = (s: CrmImportSummary, key: Key): boolean => key !== 'no_phone' || s.no_phone > 0;

/** «Already there» says what the chosen rule does to them (review 3.20). */
const labelOf = (key: Key, rule: string): string =>
  key === 'existing'
    ? I.existingBy[crmImportRuleSchema.safeParse(rule).data ?? 'fill']
    : I.summary[key];

export const summaryLines = (s: CrmImportSummary | null, rule: string) =>
  s === null
    ? []
    : KEYS.filter((key) => shown(s, key)).map((key) => ({
        key,
        label: labelOf(key, rule),
        n: String(s[key]),
      }));
