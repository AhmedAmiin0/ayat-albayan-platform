import type { ReceivablesView } from '@ab/money';
import { receivablesRoutes } from '@ab/shared';
import type { Call } from '../../core/http';

/** GET /receivables on one api client; the answer is parsed strictly. */
export function receivablesCall(call: Call): () => Promise<ReceivablesView> {
  return () => call({ route: receivablesRoutes.list });
}
