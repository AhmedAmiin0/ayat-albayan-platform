import { testConfig } from '@ab/testing/vitest';
import { mergeConfig } from 'vitest/config';

// Mutation runs only need the pricing tests; the full package suite makes each mutant slower.
export default mergeConfig(testConfig(), { test: { include: ['src/pricing/**/*.test.ts'] } });
