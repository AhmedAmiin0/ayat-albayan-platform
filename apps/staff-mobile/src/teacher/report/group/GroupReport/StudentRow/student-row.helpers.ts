import { type ReportStep, STEP_LOOK } from '@ab/client-core';
import { t, type FilterPill } from '@ab/mobile-kit';

/** A sign and a word, never the colour alone (docs/07); the open one keeps the sign's colour. */
export const pillOf = ({ id, name, state }: ReportStep): FilterPill<string> => ({
  ...STEP_LOOK[state],
  value: id,
  label: `${name} · ${t.reports.group[state]}`,
  keepTone: true,
});
