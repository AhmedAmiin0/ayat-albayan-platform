import { testConfig } from '@ab/testing/vitest';
import { mergeConfig } from 'vitest/config';
import { API_TEST } from './vitest.config.mts';

// The mutation run of the lesson call's rules (stryker.lesson-call.config.mjs): its pure tests.
const base = testConfig();
const include = ['src/modules/teaching/classroom/live/lesson-call/tests/lesson-call.{rules,callee}.test.ts'];
const only = { ...base, test: { ...base.test, include } };

export default mergeConfig(only, API_TEST);
