import { salesPackageCancelRoutes } from '@ab/shared';
import { type Call } from '../../core/http';
import type { SalesPackageCancelCalls } from './package-cancel-api.types';

/** The assistant's cancel of any student's unused package, on one api client. */
export function salesPackageCancelCalls(call: Call): SalesPackageCancelCalls {
  return {
    check: (id) => call({ route: salesPackageCancelRoutes.check, params: { id } }),
    cancel: ({ subscriptionId, body }) =>
      call({ route: salesPackageCancelRoutes.cancel, params: { id: subscriptionId }, body }),
  };
}
