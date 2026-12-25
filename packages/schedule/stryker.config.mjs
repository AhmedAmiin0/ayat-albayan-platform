import { mutationConfig } from '@ab/testing/stryker';

// The spread test holds only on the main thread's stack; Stryker runs the tests in worker threads.
export default mutationConfig({ vitest: { configFile: 'vitest.mutation.config.mts' } });
