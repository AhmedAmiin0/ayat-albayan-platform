// Mutation tests of the ring gate and the call's two sides (docs/79, rule 14):
// `pnpm --filter api mutation:lesson-call`. Only the pure rules are mutated; their own tests run.
const UNIT = 'src/modules/teaching/classroom/live/lesson-call';

export default {
  testRunner: 'vitest',
  vitest: { configFile: 'vitest.lesson-call.config.mts', related: false },
  mutate: [`${UNIT}/lesson-call.rules.ts`],
  plugins: ['@stryker-mutator/vitest-runner'],
  coverageAnalysis: 'perTest',
  reporters: ['clear-text', 'progress'],
  thresholds: { high: 90, low: 80, break: 80 },
  tempDirName: 'stryker-tmp',
  cleanTempDir: 'always',
};
