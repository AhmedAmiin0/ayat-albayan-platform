import type { PaperKindRule } from '../papers-chip';

/** A kind everybody owes, with reminders 60 and 30 days before the last day. */
export const kind = (id: string, patch: Partial<PaperKindRule> = {}): PaperKindRule => ({
  id,
  key: null,
  name_ar: id,
  name_en: null,
  audience: 'everyone',
  required: true,
  remind_days: [60, 30],
  keep_months: null,
  active: true,
  ...patch,
});
