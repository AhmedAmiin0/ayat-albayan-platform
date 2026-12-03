import { useServerNow } from '@ab/client-core';
import { subscriptionAlreadyStarted } from '@ab/money';
import type { NoCommissionNoteProps } from './NoCommissionNote.types';

/** Course started before signup (migration 20261028000942) means no commission. */
export function useNoCommissionNote({ startsOn, usedBefore, now }: NoCommissionNoteProps) {
  const serverNow = useServerNow();
  return subscriptionAlreadyStarted({
    starts_on: startsOn,
    created_at: (now ?? serverNow).toISOString(),
    lessons_used_before: usedBefore,
  });
}
