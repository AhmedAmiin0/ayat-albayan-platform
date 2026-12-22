import { useEffect, useState } from 'react';
import { subscribeCardInserts, type CardRealtimeLike } from '../../messaging/channels';
import { reopenedIn } from './room-reopen';

/**
 * True once this lesson's reopened card arrives over Realtime (the card inserts the viewer may
 * read): the ended screen offers the way back in at once. null listens to nothing.
 */
export function useLessonReopened(realtime: CardRealtimeLike, lessonId: string | null): boolean {
  const [hit, setHit] = useState<string | null>(null);
  useEffect(() => {
    if (lessonId === null) return undefined;
    return subscribeCardInserts(realtime, {
      onCard: (card) => {
        if (reopenedIn(card, lessonId)) setHit(lessonId);
      },
    });
  }, [realtime, lessonId]);
  return hit !== null && hit === lessonId;
}
