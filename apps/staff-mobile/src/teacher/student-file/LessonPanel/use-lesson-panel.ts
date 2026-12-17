import { lessonLiveKeys, lessonStarted, lessonWindowQueryOptions } from '@ab/client-core';
import { dateClockText } from '@ab/time';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { call, locale, pathKey, t, useClockCycle, useElapsedSince } from '@ab/mobile-kit';
import { useOpenLessonRoom } from '@/student-file';
import type { LessonPanelProps, LessonPanelView, PanelForm } from './LessonPanel.types';

const FIELDS = { weekday: 'long', day: 'numeric', month: 'long' } as const;

/**
 * The student's next lesson as the chat's window read gives it (the server decides which), its
 * move and cancel forms, and after either: her lessons and the window read again.
 */
export function useLessonPanel({ studentId, tz }: LessonPanelProps): LessonPanelView {
  const client = useQueryClient();
  const cycle = useClockCycle();
  const [form, setForm] = useState<PanelForm>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const refs = { audience: 'teacher', studentId } as const;
  const window = useQuery(lessonWindowQueryOptions(call, refs));
  const next = window.data?.next ?? null;
  const started = lessonStarted(window.data, useElapsedSince(window.dataUpdatedAt));
  const room = useOpenLessonRoom(() => studentId);
  const done = (message: string) => {
    setForm(null);
    setNotice(message);
    const lessons = [pathKey('/lessons'), pathKey('/teachers/me')];
    const keys = [...lessons, ...lessonLiveKeys.windows(), ...lessonLiveKeys.runnings()];
    void Promise.all(keys.map((queryKey) => client.invalidateQueries({ queryKey })));
  };
  const at = (iso: string) => dateClockText(new Date(iso), { tz, locale, cycle }, FIELDS);
  return {
    refs,
    next,
    when: next ? at(next.starts_at) : t.teacherLessonPanel.noLesson,
    serverNow: window.data?.server_now,
    closedReason: started ? t.teacherLessonPanel.startedHint : null,
    form,
    open: (f) => {
      setNotice(null);
      setForm(f);
    },
    ...room,
    notice,
    done,
  };
}
