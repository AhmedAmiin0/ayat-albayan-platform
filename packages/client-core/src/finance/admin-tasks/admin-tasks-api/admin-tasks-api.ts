import { adminTaskRoutes } from '@ab/shared';
import type { Call } from '../../../core/http';
import type { AdminTaskCalls } from './admin-tasks-api.types';

/** Admin tasks (S7, S8) on one api client; paths and answers from the routes. */
export function adminTaskCalls(call: Call): AdminTaskCalls {
  return {
    list: (query) => call({ route: adminTaskRoutes.list, query }),
    done: (id) => call({ route: adminTaskRoutes.done, params: { id } }),
  };
}
