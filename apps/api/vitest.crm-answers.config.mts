import { testConfig } from '@ab/testing/vitest';
import { mergeConfig } from 'vitest/config';
import { API_TEST } from './vitest.config.mts';

// The mutation run of the answers' pure rules (stryker.crm-answers.config.mjs): their unit tests.
const base = testConfig();
const UNIT = 'src/modules/messaging/numbers/crm/ai/draft';
const include = [`${UNIT}/outgoing/tests/*.test.ts`, `${UNIT}/checks/tests/*.test.ts`];
const only = { ...base, test: { ...base.test, include } };

export default mergeConfig(only, API_TEST);
