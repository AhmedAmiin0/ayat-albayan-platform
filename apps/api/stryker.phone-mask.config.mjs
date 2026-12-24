// Mutation tests of the mask a teacher reads through (docs/72 Part 7, rule 14):
// `pnpm --filter api mutation:phone-mask`. Only the unit's own files are mutated; its tests run.
const UNIT = 'src/common/rules/phone-mask';

export default {
  testRunner: 'vitest',
  vitest: { configFile: 'vitest.phone-mask.config.mts', related: false },
  mutate: [`${UNIT}/*.ts`, `!${UNIT}/index.ts`],
  plugins: ['@stryker-mutator/vitest-runner'],
  coverageAnalysis: 'perTest',
  reporters: ['clear-text', 'progress'],
  thresholds: { high: 90, low: 80, break: 80 },
  tempDirName: 'stryker-tmp',
  cleanTempDir: 'always',
};
