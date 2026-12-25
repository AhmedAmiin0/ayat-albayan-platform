import { testConfig } from '@ab/testing/vitest';
import { configDefaults } from 'vitest/config';

// Stryker runs the tests in worker threads, where a changed TZ has no effect: the test that puts
// the whole process in another zone cannot run there.
const base = testConfig();
const exclude = [...configDefaults.exclude, 'src/zone/calendar/tests/host-zone.test.ts'];

export default { ...base, test: { ...base.test, exclude } };
