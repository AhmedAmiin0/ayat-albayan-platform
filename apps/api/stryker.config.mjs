// Mutation tests of the word marks decisions and service (docs/73 «Feature tests», rule 14):
// `pnpm --filter api mutation:word-marks`. Only these files are mutated; their own tests run.
const UNIT = 'src/modules/reporting/word-marks';

export default {
  testRunner: 'vitest',
  vitest: { configFile: 'vitest.word-marks.config.mts', related: false },
  mutate: [`${UNIT}/word-marks.rules.ts`, `${UNIT}/word-marks.service.ts`],
  plugins: ['@stryker-mutator/vitest-runner'],
  coverageAnalysis: 'perTest',
  reporters: ['clear-text', 'progress'],
  thresholds: { high: 90, low: 80, break: 80 },
  tempDirName: 'stryker-tmp',
  cleanTempDir: 'always',
};
