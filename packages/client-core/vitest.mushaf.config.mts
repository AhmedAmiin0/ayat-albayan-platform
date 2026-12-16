import { testConfig } from '@ab/testing/vitest';

// The mutation run of the shared page (stryker.mushaf.config.mjs) needs only its own tests.
const base = testConfig();

export default {
  ...base,
  test: { ...base.test, include: ['src/teaching/lesson-room/mushaf/**/*.test.{ts,tsx}'] },
};
