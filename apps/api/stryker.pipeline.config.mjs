// Mutation tests of the pipeline's move rules and trial state (docs/77-crm-pipeline-plan, rule
// 14): `pnpm --filter api mutation:pipeline`. Only the pure rules are mutated; their own tests run.
const UNIT = 'src/modules/sales/pipeline';

export default {
  testRunner: 'vitest',
  vitest: { configFile: 'vitest.pipeline.config.mts', related: false },
  mutate: [`${UNIT}/move/board-move.ts`, `${UNIT}/trial/trial-state.ts`],
  plugins: ['@stryker-mutator/vitest-runner'],
  coverageAnalysis: 'perTest',
  reporters: ['clear-text', 'progress'],
  thresholds: { high: 90, low: 80, break: 80 },
  tempDirName: 'stryker-tmp',
  cleanTempDir: 'always',
};
