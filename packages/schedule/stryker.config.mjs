import { LOGIC_FILES, mutationConfig } from '@ab/testing/stryker';

// These schemas hold rules, not only shapes.
const RULES = ['src/groups/times/times.schemas.ts'];

// The spread test holds only on the main thread's stack; Stryker runs the tests in worker threads.
export default mutationConfig({
  mutate: [...LOGIC_FILES, ...RULES],
  vitest: { configFile: 'vitest.mutation.config.mts' },
});
