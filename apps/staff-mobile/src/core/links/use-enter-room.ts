import { useEffect, useRef, useState } from 'react';
import { logWarning, useRootGate } from '@ab/mobile-kit';
import type { RoomKind } from '@ab/schedule';
import { openRoom, useRoomsInApp } from '@/classroom';
import { homeOf } from '@/core/links/link-home';

/**
 * Joins a linked room through the app's own switch (in the app or the web room) once its id is
 * known (null: not yet, or not held in our rooms). A cold-started link has nothing beneath it, so
 * the reader's landing goes there, under the room. True once the API refused the join.
 */
export function useEnterRoom(kind: RoomKind, id: string | null): boolean {
  const inApp = useRoomsInApp();
  const beneath = homeOf(useRootGate());
  const [failed, setFailed] = useState(false);
  // One join per room: the setting may still arrive after the id and must not join again.
  const joined = useRef<string | null>(null);
  useEffect(() => {
    if (id === null || joined.current === id) return;
    joined.current = id;
    const fail = (error: unknown): void => {
      logWarning(error);
      setFailed(true);
    };
    openRoom({ kind, id }, inApp, { beneath }).catch(fail);
  }, [kind, id, inApp, beneath]);
  return failed;
}
