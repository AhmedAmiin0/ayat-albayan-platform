import { type ReportStepState, STEP_LOOK } from '@ab/client-core';
import { t } from '@ab/web-kit';

/** A sign and a word, never the colour alone (docs/07). */
export const stepChip = (state: ReportStepState) => ({
  ...STEP_LOOK[state],
  label: t.reports.group[state],
});
