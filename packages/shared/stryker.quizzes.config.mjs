// Mutation tests of what decides a mark (rule 14): `pnpm --filter @ab/shared mutation:quizzes`.
const UNIT = 'src/learning/quizzes';

export default {
  testRunner: 'vitest',
  vitest: { configFile: 'vitest.config.mts' },
  mutate: [
    `${UNIT}/{bank,chance,exam,marking,points,primitives,questions,results,schemes,sitting}/**/*.ts`,
    `!${UNIT}/**/*.{test,types}.ts`,
    `!${UNIT}/**/index.ts`,
    // Names and numbers of the ready schemes, not decisions.
    `!${UNIT}/schemes/ready-kinds.ts`,
  ],
  plugins: ['@stryker-mutator/vitest-runner'],
  coverageAnalysis: 'perTest',
  reporters: ['clear-text', 'progress'],
  thresholds: { high: 90, low: 80, break: 80 },
  tempDirName: 'stryker-tmp',
  cleanTempDir: 'always',
};
