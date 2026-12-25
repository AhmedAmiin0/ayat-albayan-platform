import { testConfig } from '@ab/testing/vitest';
import { mergeConfig } from 'vitest/config';
import { API_TEST } from './vitest.config.mts';

// The mutation run of the phone mask (stryker.phone-mask.config.mjs): its own tests only.
const base = testConfig();
const include = ['src/common/rules/phone-mask/tests/{cut-numbers,calendar-day,day-texts,homework,lesson-days,link-ids,lists,masked-edit,phone-link,phone-mask,phone-tail,spared-runs,split-links}.test.ts'];
const only = { ...base, test: { ...base.test, include } };

export default mergeConfig(only, API_TEST);
