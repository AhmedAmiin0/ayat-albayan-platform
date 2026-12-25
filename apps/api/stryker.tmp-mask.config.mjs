// Mutation tests of the mask a teacher reads through (docs/72 Part 7, rule 14):
// `pnpm --filter api mutation:phone-mask`. Only the unit's own files are mutated; its tests run.
const UNIT = 'src/common/rules/phone-mask';

export default {
  testRunner: 'vitest',
  vitest: { configFile: 'vitest.tmp-mask.config.mts', related: false },
  mutate: ['src/common/rules/phone-mask/link-ids.ts:20-52', 'src/common/rules/phone-mask/phone-link.ts:40-75', 'src/common/rules/phone-mask/run-lists.ts:80-125', 'src/common/rules/phone-mask/run-outline.ts:110-131', 'src/common/rules/phone-mask/spared-runs.ts:18-36'],
  plugins: ['@stryker-mutator/vitest-runner'],
  coverageAnalysis: 'perTest',
  reporters: ['clear-text', 'progress'],
  thresholds: { high: 90, low: 80, break: 80 },
  tempDirName: 'stryker-tmp',
  cleanTempDir: 'always',
};
