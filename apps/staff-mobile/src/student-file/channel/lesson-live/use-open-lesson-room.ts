import { teacherLessonProblem } from '@ab/client-core';
import { useRef, useState } from 'react';
import { t } from '@ab/mobile-kit';
import { openRoom, useRoomsInApp } from '@/classroom';

export interface OpenLessonRoom {
  join: (lessonId: string) => void;
  busy: boolean;
  /** Why the last join was refused (outside the window, or anything else). */
  error: string | null;
}

/**
 * The lesson's room on the phone (in the app, or the browser), API first so a refusal shows;
 * `studentOf` names whose chat the room holds.
 */
export function useOpenLessonRoom(
  studentOf: (lessonId: string) => string | undefined,
): OpenLessonRoom {
  const inApp = useRoomsInApp();
  const inFlight = useRef(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const join = async (lessonId: string) => {
    if (inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    setError(null);
    try {
      const studentId = studentOf(lessonId);
      await openRoom({ kind: 'lesson', id: lessonId }, inApp, { studentId });
    } catch (e) {
      const outside = teacherLessonProblem(e) === 'outside_lesson_window';
      setError(outside ? t.lessonLive.outsideWindow : t.lessonLive.joinFailed);
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  };
  return { join: (lessonId) => void join(lessonId), busy, error };
}
