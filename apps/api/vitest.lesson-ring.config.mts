import { testConfig } from '@ab/testing/vitest';
import { mergeConfig } from 'vitest/config';
import { API_TEST } from './vitest.config.mts';

// The mutation run of the ring rules (stryker.lesson-ring.config.mjs): their own tests only.
const base = testConfig();
const unit = 'src/modules/teaching/student-recordings/lesson-ring/tests';
const include = [`${unit}/lesson-ring.{rules,refusal,facts}.test.ts`];
const only = { ...base, test: { ...base.test, include } };

export default mergeConfig(only, API_TEST);
