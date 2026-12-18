// Mutation tests of the attendance ask and ring timing (docs/76, rule 14):
// `pnpm --filter api mutation:lesson-attend`. Only the pure plan is mutated; its own tests run.
const UNIT = 'src/modules/messaging/messaging-jobs/lesson-attend';

export default {
  testRunner: 'vitest',
  vitest: { configFile: 'vitest.lesson-attend.config.mts', related: false },
  mutate: [`${UNIT}/lesson-attend.plan.ts`],
  plugins: ['@stryker-mutator/vitest-runner'],
  coverageAnalysis: 'perTest',
  reporters: ['clear-text', 'progress'],
  thresholds: { high: 90, low: 80, break: 80 },
  tempDirName: 'stryker-tmp',
  cleanTempDir: 'always',
};
