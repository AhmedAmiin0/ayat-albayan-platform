import { testConfig } from '@ab/testing/vitest';
import { mergeConfig } from 'vitest/config';
import { API_TEST } from './vitest.config.mts';

// The mutation run of the pipeline rules (stryker.pipeline.config.mjs): their own tests only.
const base = testConfig();
const include = [
  'src/modules/sales/pipeline/move/tests/board-move.*.test.ts',
  'src/modules/sales/pipeline/trial/tests/trial-state.test.ts',
];
const only = { ...base, test: { ...base.test, include } };

export default mergeConfig(only, API_TEST);
