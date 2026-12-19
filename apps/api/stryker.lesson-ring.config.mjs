// Mutation tests of the ring from inside the lesson (docs/76 §9, rule 14):
// `pnpm --filter api mutation:lesson-ring`. Only the pure rules are mutated; their own tests run.
const UNIT = 'src/modules/teaching/student-recordings/lesson-ring';

export default {
  testRunner: 'vitest',
  vitest: { configFile: 'vitest.lesson-ring.config.mts', related: false },
  mutate: [`${UNIT}/lesson-ring.rules.ts`],
  plugins: ['@stryker-mutator/vitest-runner'],
  coverageAnalysis: 'perTest',
  reporters: ['clear-text', 'progress'],
  thresholds: { high: 90, low: 80, break: 80 },
  tempDirName: 'stryker-tmp',
  cleanTempDir: 'always',
};
