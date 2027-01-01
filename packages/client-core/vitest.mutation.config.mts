import { testConfig } from '@ab/testing/vitest';

// The mutation run of the shared pages (stryker.config.mjs) needs only their own tests.
const base = testConfig();

export default {
  ...base,
  test: { ...base.test, include: ['src/teaching/lesson-room/{mushaf,books}/**/*.test.{ts,tsx}'] },
};
