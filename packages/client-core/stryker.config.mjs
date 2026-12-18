// docs/73 and docs/74 feature tests: mutation tests on the shared pages' reducers, permissions,
// sync merges and stores, which decide what every participant sees.
const MUSHAF = 'src/teaching/lesson-room/mushaf';
const BOOKS = 'src/teaching/lesson-room/books';

export default {
  testRunner: 'vitest',
  plugins: ['@stryker-mutator/vitest-runner'],
  vitest: { configFile: 'vitest.mushaf.config.mts', related: false },
  mutate: [
    `${MUSHAF}/model/*.ts`,
    `${MUSHAF}/store/mushaf-store.ts`,
    `${MUSHAF}/store/mushaf-local.ts`,
    `${MUSHAF}/store/mushaf-selectors.ts`,
    `${BOOKS}/model/*.ts`,
    `${BOOKS}/store/book-store.ts`,
    `${BOOKS}/store/book-selectors.ts`,
    `!${MUSHAF}/**/*.types.ts`,
    `!${MUSHAF}/**/index.ts`,
    `!${BOOKS}/**/*.types.ts`,
    `!${BOOKS}/**/index.ts`,
  ],
  coverageAnalysis: 'perTest',
  thresholds: { high: 90, low: 80, break: 80 },
  reporters: ['clear-text', 'progress'],
  tempDirName: 'stryker-tmp',
  cleanTempDir: 'always',
};
