import { testConfig } from '@ab/testing/vitest';

// The mutation run (stryker.config.mjs) needs only the tests of the files it mutates.
const base = testConfig();

export default {
  ...base,
  test: { ...base.test, include: ['src/teaching/lesson-room/{mushaf,books,lesson-ring}/**/*.test.{ts,tsx}'] },
};
