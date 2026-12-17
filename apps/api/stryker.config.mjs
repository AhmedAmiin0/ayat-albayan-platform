// Mutation tests of the word marks decisions and service (docs/73 «Feature tests», rule 14):
// `pnpm --filter api mutation:word-marks`. Only these files are mutated; their own tests run.
const UNIT = 'src/modules/reporting/word-marks';

export default {
  testRunner: 'vitest',
  // related: only the tests that import a mutated file run.
  vitest: { configFile: 'vitest.config.mts', related: true },
  mutate: [`${UNIT}/word-marks.rules.ts`, `${UNIT}/word-marks.service.ts`],
  plugins: ['@stryker-mutator/vitest-runner'],
  coverageAnalysis: 'perTest',
  // The related API tests boot Nest test apps; a cold CI runner needs more than the 5 min default.
  dryRunTimeoutMinutes: 15,
  reporters: ['clear-text', 'progress'],
  thresholds: { high: 90, low: 80, break: 80 },
  tempDirName: 'stryker-tmp',
  cleanTempDir: 'always',
};
