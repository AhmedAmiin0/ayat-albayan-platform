import { useEffect, useRef, useState } from 'react';
import { logWarning } from '@ab/mobile-kit';
import { openRoom, useRoomsInApp } from '@/classroom';

/** A cold-started link has nothing beneath it: the teacher's landing goes there, under the room. */
const BENEATH = '/teacher/today';

/**
 * Joins a lesson's room through the app's own switch (in the app or the web room) once its id is
 * known (null: not yet, or not held in the classroom). True once the API refused the join.
 */
export function useEnterRoom(lessonId: string | null): boolean {
  const inApp = useRoomsInApp();
  const [failed, setFailed] = useState(false);
  // One join per lesson: the setting may still arrive after the id and must not join again.
  const joined = useRef<string | null>(null);
  useEffect(() => {
    if (lessonId === null || joined.current === lessonId) return;
    joined.current = lessonId;
    const fail = (error: unknown): void => {
      logWarning(error);
      setFailed(true);
    };
    openRoom({ kind: 'lesson', id: lessonId }, inApp, { beneath: BENEATH }).catch(fail);
  }, [lessonId, inApp]);
  return failed;
}
