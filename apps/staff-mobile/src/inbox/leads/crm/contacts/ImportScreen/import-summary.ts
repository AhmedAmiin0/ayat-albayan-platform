import { crmImportRuleSchema, type CrmImportRule, type CrmImportSummary } from '@ab/shared';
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

type ByRule = Readonly<Record<CrmImportRule, string>>;

/** «Already there» for the rule: what it will do (the review) or what it did (the report). */
export const existingWord = (words: ByRule, rule: string): string =>
  words[crmImportRuleSchema.safeParse(rule).data ?? 'fill'];

export const summaryLines = (s: CrmImportSummary | null, existing: string) =>
  s === null
    ? []
    : KEYS.filter((key) => shown(s, key)).map((key) => ({
        key,
        label: key === 'existing' ? existing : I.summary[key],
        n: String(s[key]),
      }));
