// Mutation tests of the decisions of heavy work (docs/09 «Heavy work», rule 14): how a turn ends,
// when a paper may be printed, and its taker. `pnpm --filter api mutation:work`.
const PDF = 'src/modules/reporting/report-pdf';

export default {
  testRunner: 'vitest',
  vitest: { configFile: 'vitest.work.config.mts', related: false },
  mutate: [
    'src/common/jobs/work/turn/verdict.ts',
    'src/common/jobs/work/turn/work-turn.ts',
    `${PDF}/ready/render-cutoff.ts`,
    `${PDF}/paper/report-paper.taker.ts`,
  ],
  plugins: ['@stryker-mutator/vitest-runner'],
  coverageAnalysis: 'perTest',
  reporters: ['clear-text', 'progress'],
  thresholds: { high: 90, low: 80, break: 80 },
  tempDirName: 'stryker-tmp',
  cleanTempDir: 'always',
};
