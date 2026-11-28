import { usedBeforeRoutes } from '@ab/shared';
import type { Call } from '../../core/http';
import type { UsedBeforeCalls } from './used-before-api.types';

/** A package's lessons used before the platform, on one api client. */
export function usedBeforeCalls(call: Call): UsedBeforeCalls {
  return {
    state: (id) => call({ route: usedBeforeRoutes.state, params: { id } }),
    edit: ({ id, lessonsUsedBefore }) =>
      call({ route: usedBeforeRoutes.edit, params: { id }, body: { lessonsUsedBefore } }),
  };
}
