import type { CrmWindowLeft } from '@ab/client-core';
import { replyWindow, type ThreadView } from '@ab/shared';

/** Under this many hours left an unanswered chat shows its reply deadline on the list. */
const DEADLINE_HOURS = 2;

/** Time left when the family wrote last and the window closes soon; else null (no chip). */
export function deadlineLeft(
  th: Pick<ThreadView, 'last_inbound_at' | 'last_direction'>,
  serverNow: string,
): CrmWindowLeft | null {
  const w = replyWindow(th.last_inbound_at ?? null, serverNow);
  const due = w.kind === 'open' && w.hoursLeft < DEADLINE_HOURS && th.last_direction === 'inbound';
  return due ? w : null;
}
