import { testConfig } from '@ab/testing/vitest';
import { mergeConfig } from 'vitest/config';
import { API_TEST, REAL_STORE } from './vitest.config.mts';

// The queue delivery on a real store (`pnpm --filter api test:queue`): the workflow queue-store
// starts the store of deploy/staging/docker-compose.yml for it. Red without one, never skipped.
if (!process.env.WORK_QUEUE_TEST_URL) throw new Error('test:queue needs WORK_QUEUE_TEST_URL');

const base = testConfig();
// One file at a time: a test may fill the store that all of them share.
const alone = { include: [`src/${REAL_STORE}`], fileParallelism: false };
const only = { ...base, test: { ...base.test, ...alone } };

export default mergeConfig(only, API_TEST);
