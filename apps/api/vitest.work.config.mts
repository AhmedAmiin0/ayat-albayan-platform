import { testConfig } from '@ab/testing/vitest';
import { mergeConfig } from 'vitest/config';
import { API_TEST } from './vitest.config.mts';

// The mutation run of heavy work (stryker.work.config.mjs) needs only its own tests.
const base = testConfig();
const include = [
  'src/common/jobs/work/**/*.test.ts',
  'src/modules/reporting/report-pdf/paper/**/*.test.ts',
  'src/modules/reporting/report-pdf/ready/**/*.test.ts',
];
const only = { ...base, test: { ...base.test, include } };

export default mergeConfig(only, API_TEST);
