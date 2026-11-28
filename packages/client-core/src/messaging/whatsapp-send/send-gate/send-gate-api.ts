import { gateRoutes } from '@ab/settings';
import { type Call } from '../../../core/http';
import type { SendGateCalls } from './send-gate-api.types';

/** The send-gate switches and the CRM cut-over tick; each answers the full academy settings. */
export function sendGateCalls(call: Call): SendGateCalls {
  return {
    sending: (body) => call({ route: gateRoutes.sending, body }),
    auto: (body) => call({ route: gateRoutes.auto, body }),
    cutover: (body) => call({ route: gateRoutes.cutover, body }),
  };
}
