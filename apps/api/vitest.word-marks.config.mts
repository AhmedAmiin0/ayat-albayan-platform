import { testConfig } from '@ab/testing/vitest';
import { mergeConfig } from 'vitest/config';
import { API_TEST } from './vitest.config.mts';

// The mutation run of the word marks (stryker.config.mjs) needs only its own tests; `related`
// pulled in most of the API suite through shared imports and outran the dry-run timeout.
const base = testConfig();
const include = ['src/modules/reporting/word-marks/**/*.test.ts'];
const only = { ...base, test: { ...base.test, include } };

export default mergeConfig(only, API_TEST);
