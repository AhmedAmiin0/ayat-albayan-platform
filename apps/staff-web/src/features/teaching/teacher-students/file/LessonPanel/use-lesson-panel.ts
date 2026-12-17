import { lessonLiveKeys, lessonStarted, lessonWindowQueryOptions } from '@ab/client-core';
import { dateClockText } from '@ab/time';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useId, useState } from 'react';
import { call, t, useClock, useElapsedSince } from '@ab/web-kit';
import { LESSONS_KEY } from '@/features/teaching/schedule';
import { useOpenLesson } from '@/features/teaching/student-channel';
import type { LessonPanelProps, LessonPanelView, PanelDialog } from './LessonPanel.types';

const FIELDS = { weekday: 'long', day: 'numeric', month: 'long' } as const;

/**
 * The student's next lesson as the chat's window read gives it (the server decides which), its
 * move and cancel dialogs, and after either: the file's lessons and the window read again.
 */
export function useLessonPanel({ studentId, tz }: LessonPanelProps): LessonPanelView {
  const client = useQueryClient();
  const clock = useClock();
  const [dialog, setDialog] = useState<PanelDialog>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const refs = { audience: 'teacher', studentId } as const;
  const window = useQuery(lessonWindowQueryOptions(call, refs));
  const next = window.data?.next ?? null;
  const started = lessonStarted(window.data, useElapsedSince(window.dataUpdatedAt));
  const done = (message: string) => {
    setDialog(null);
    setNotice(message);
    const keys = [LESSONS_KEY, ...lessonLiveKeys.windows(), ...lessonLiveKeys.runnings()];
    void Promise.all(keys.map((queryKey) => client.invalidateQueries({ queryKey })));
  };
  return {
    headingId: useId(),
    refs,
    next,
    loading: window.isPending,
    when: next
      ? dateClockText(new Date(next.starts_at), { tz, ...clock }, FIELDS)
      : t.teacherLessonPanel.noLesson,
    serverNow: window.data?.server_now,
    closedReason: started ? t.teacherLessonPanel.startedHint : null,
    dialog,
    open: (d) => {
      setNotice(null);
      setDialog(d);
    },
    join: useOpenLesson(),
    notice,
    done,
  };
}
