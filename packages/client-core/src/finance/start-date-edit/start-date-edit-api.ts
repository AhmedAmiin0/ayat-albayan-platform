import { startDateEditRoutes, type StartDateEditResult } from '@ab/shared';
import type { Call } from '../../core/http';

/** PATCH /subscriptions/:id/start-date on one api client; the answer is parsed strictly. */
export function startDateEditCall(
  call: Call,
): (id: string, startsOn: string) => Promise<StartDateEditResult> {
  return (id, startsOn) =>
    call({ route: startDateEditRoutes.edit, params: { id }, body: { startsOn } });
}
