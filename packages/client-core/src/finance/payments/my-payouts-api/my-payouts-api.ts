import { myPayoutRoutes } from '@ab/shared';
import { type Call } from '../../../core/http';
import type { MyPayoutCalls } from './my-payouts-api.types';

/** The signed-in teacher's own payouts; the api takes the teacher from the token. */
export function myPayoutCalls(call: Call): MyPayoutCalls {
  return {
    list: () => call({ route: myPayoutRoutes.mine, query: {} }),
  };
}
