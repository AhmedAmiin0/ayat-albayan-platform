import { testAccountRoutes } from '@ab/shared';
import type { Call } from '../../../../core/http';
import type { TestFlagCalls } from './test-flag-api.types';

/** PATCH …/test {is_test} (docs/56) on one api client: the whole family flips on the server. */
export function testFlagCalls(call: Call): TestFlagCalls {
  return {
    user: ({ id, isTest }) =>
      call({ route: testAccountRoutes.user, params: { id }, body: { is_test: isTest } }),
    student: ({ id, isTest }) =>
      call({ route: testAccountRoutes.student, params: { id }, body: { is_test: isTest } }),
  };
}
