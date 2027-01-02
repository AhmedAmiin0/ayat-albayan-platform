import { useRef } from 'react';
import { closedBy } from '../../model/room-phase';
import type { RoomClient } from '../../model/room-types';

/** What runs on a device, counted per visit: no answer of one visit reaches the next join. */
export function useVisit(client: RoomClient) {
  const visit = useRef({ running: 0 });
  return {
    busy: () => visit.current.running > 0,
    next: () => {
      visit.current = { running: 0 };
    },
    /** The answer, or nothing once the room is over or joined again. */
    during: async <T>(act: () => Promise<T>): Promise<[] | [T]> => {
      const here = visit.current;
      here.running += 1;
      const answer = await act().finally(() => {
        here.running -= 1;
      });
      const over = closedBy(client.snapshot().status) !== undefined;
      return here === visit.current && !over ? [answer] : [];
    },
  };
}
