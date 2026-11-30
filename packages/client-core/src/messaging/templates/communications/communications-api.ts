import { communicationsRoutes } from '@ab/shared';
import type { Call } from '../../../core/http';
import type { CommunicationsCalls } from './communications-api.types';

/** Legacy vs module parity and the read switch, on one api client. */
export function communicationsCalls(call: Call): CommunicationsCalls {
  return {
    parity: () => call({ route: communicationsRoutes.parity }),
    setSource: (source) => call({ route: communicationsRoutes.source, body: { source } }),
  };
}
