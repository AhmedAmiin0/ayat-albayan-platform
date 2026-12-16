// docs/73 feature tests: mutation tests on the shared page's reducer, permissions, sync merge and
// store, which decide what every participant sees.
const MUSHAF = 'src/teaching/lesson-room/mushaf';

/** @type {import('@stryker-mutator/api/core').PartialStrykerOptions} */
export default {
  testRunner: 'vitest',
  plugins: ['@stryker-mutator/vitest-runner'],
  vitest: { configFile: 'vitest.mushaf.config.mts', related: false },
  mutate: [
    `${MUSHAF}/model/*.ts`,
    `${MUSHAF}/store/mushaf-store.ts`,
    `${MUSHAF}/store/mushaf-local.ts`,
    `${MUSHAF}/store/mushaf-selectors.ts`,
    `!${MUSHAF}/**/*.types.ts`,
    `!${MUSHAF}/**/index.ts`,
  ],
  coverageAnalysis: 'perTest',
  thresholds: { high: 90, low: 80, break: 80 },
  reporters: ['clear-text', 'progress'],
  tempDirName: 'stryker-tmp',
  cleanTempDir: 'always',
};
