// Mutation tests of what may leave the server and the checks around a draft (docs/77 §8, rule 14):
// `pnpm --filter api mutation:crm-answers`. Only the pure rules are mutated; their own tests run.
const UNIT = 'src/modules/messaging/numbers/crm/ai/draft';

export default {
  testRunner: 'vitest',
  vitest: { configFile: 'vitest.crm-answers.config.mts', related: false },
  mutate: [
    `${UNIT}/outgoing/mask.ts`,
    `${UNIT}/outgoing/outgoing-turns.ts`,
    `${UNIT}/outgoing/question.ts`,
    `${UNIT}/checks/hand-over.ts`,
    `${UNIT}/checks/claims.ts`,
    `${UNIT}/checks/offered-sources.ts`,
  ],
  plugins: ['@stryker-mutator/vitest-runner'],
  coverageAnalysis: 'perTest',
  reporters: ['clear-text', 'progress'],
  thresholds: { high: 90, low: 80, break: 80 },
  tempDirName: 'stryker-tmp',
  cleanTempDir: 'always',
};
