import base from './vitest.config.mts';

// The mutation run of the word marks (stryker.config.mjs) needs only its own tests; `related`
// pulled in most of the API suite through shared imports and outran the dry-run timeout.
export default {
  ...base,
  test: { ...base.test, include: ['src/modules/reporting/word-marks/**/*.test.ts'] },
};
