import { testsBeside } from '@ab/testing/tests-beside';
import { testConfig } from '@ab/testing/vitest';
import { mergeConfig } from 'vitest/config';
import { DECISIONS } from './stryker.config.mjs';
import { API_TEST } from './vitest.config.mts';

const base = testConfig();
const only = { ...base, test: { ...base.test, include: testsBeside(DECISIONS) } };

export default mergeConfig(only, API_TEST);
