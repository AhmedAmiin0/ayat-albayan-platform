import { testsBeside } from '@ab/testing/tests-beside';
import { testConfig } from '@ab/testing/vitest';
import { DECISIONS } from './stryker.config.mjs';

const base = testConfig();

export default { ...base, test: { ...base.test, include: testsBeside(DECISIONS) } };
