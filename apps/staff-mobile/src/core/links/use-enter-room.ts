import { useMutation } from '@tanstack/react-query';
import { useEffect } from 'react';
import { logWarning, useFocusCheck, useRootGate } from '@ab/mobile-kit';
import type { RoomTarget } from '@ab/schedule';
import { openRoom, useRoomsInApp } from '@/classroom';
import { homeOf } from '@/core/links/link-home';
import type { LastJoin, LinkedRoom, RoomEntry } from './use-enter-room.types';

/**
 * One join for a press: again only after a newer answer to one that failed (the link was pressed
 * again).
 */
const mayJoin = (last: LastJoin, answeredAt: number): boolean =>
  last.isIdle || (last.isError && answeredAt > last.submittedAt);

/**
 * Joins a linked room through the app's own switch (in the app or the web room) once its id is
 * known. Nothing opens for a reader who left before the join answered. A cold-started link has
 * nothing beneath it, so the reader's landing goes there, under the room.
 */
export function useEnterRoom({ kind, id, answeredAt }: LinkedRoom): RoomEntry {
  const inApp = useRoomsInApp();
  const beneath = homeOf(useRootGate());
  const here = useFocusCheck();
  const last = useMutation({
    mutationFn: (room: RoomTarget) => openRoom(room, inApp, { beneath, here }),
    onError: logWarning,
  });
  const { mutate } = last;
  const due = mayJoin(last, answeredAt) ? id : null;
  useEffect(() => {
    if (due !== null) mutate({ kind, id: due });
  }, [kind, due, mutate]);
  return { error: last.error, retry: last.reset };
}
