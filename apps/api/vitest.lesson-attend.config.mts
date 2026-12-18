import { testConfig } from '@ab/testing/vitest';
import { mergeConfig } from 'vitest/config';
import { API_TEST } from './vitest.config.mts';

// The mutation run of the attendance plan (stryker.lesson-attend.config.mjs): its own tests only.
const base = testConfig();
const include = ['src/modules/messaging/messaging-jobs/lesson-attend/tests/lesson-attend.*.test.ts'];
const only = { ...base, test: { ...base.test, include } };

export default mergeConfig(only, API_TEST);
