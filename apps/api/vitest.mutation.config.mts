import { QuickFirst } from '@ab/testing/quick-first';
import { testsBeside } from '@ab/testing/tests-beside';
import { testConfig } from '@ab/testing/vitest';
import { mergeConfig } from 'vitest/config';
import { DECISIONS } from './stryker.config.mjs';
import { API_TEST } from './vitest.config.mts';

const base = testConfig();
const include = testsBeside(DECISIONS);
const only = { ...base, test: { ...base.test, include, sequence: { sequencer: QuickFirst } } };

export default mergeConfig(only, API_TEST);
