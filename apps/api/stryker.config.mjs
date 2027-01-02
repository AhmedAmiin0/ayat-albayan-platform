// The API's decisions that need no database: money, dates, lesson states, who gets a reminder, how
// a turn of heavy work ends and what a teacher sees of a phone.
import { mutationConfig, NO_LOGIC } from '@ab/testing/stryker';

const REPORTING = 'src/modules/reporting';

export const DECISIONS = [
  'src/common/rules/**/*.ts',
  'src/common/jobs/work/turn/{verdict,work-turn}.ts',
  'src/**/*.{plan,rules,policy}.ts',
  'src/modules/sales/pipeline/{move/board-move,trial/trial-state}.ts',
  `${REPORTING}/report-pdf/{ready/render-cutoff,paper/report-paper.taker}.ts`,
  `${REPORTING}/word-marks/word-marks.service.ts`,
  'src/modules/finance/stripe/renewals/plan/*.ts',
  ...NO_LOGIC,
];

export default mutationConfig({
  mutate: DECISIONS,
  vitest: { configFile: 'vitest.mutation.config.mts', related: false },
});
