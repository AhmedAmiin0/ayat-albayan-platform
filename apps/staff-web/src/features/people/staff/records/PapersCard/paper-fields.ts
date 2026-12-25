import { t } from '@ab/web-kit';

const F = t.hr.file.papers.form;

/** Asked the same way of a paper the office adds and of one it takes over. */
export const LAST_DAY = {
  label: F.lastDay,
  hint: F.lastDayHint,
  type: 'date',
  dir: 'ltr',
} as const;
