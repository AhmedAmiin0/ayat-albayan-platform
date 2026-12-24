import { isClosedLesson, periodWindow, stepPeriod } from '@ab/schedule';
import { zonedPartsIn } from '@ab/time';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useNow, useViewerTz } from '@ab/web-kit';
import { periodTitle } from '@/features/teaching/schedule';
import { myLessonsQuery, teacherMeQuery } from '@/features/teaching/teacher/api';
import { sheetFor } from '@/features/teaching/teacher/lessons/sheet-for';
import type { MyDayProps } from './MyDay.types';

/** Her day's own lessons (GET /teachers/me/lessons over the day); closed ones stay off. */
export function useMyDay({ date, onDate }: MyDayProps) {
  const tz = useViewerTz();
  const today = zonedPartsIn(useNow(), tz).date;
  const window = periodWindow('day', date, tz);
  const lessons = useQuery(
    myLessonsQuery({ from: new Date(window.from), to: new Date(window.to) }),
  );
  const me = useQuery(teacherMeQuery);
  const [openId, setOpenId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  return {
    ...{ today, lessons, openId, notice, setNotice },
    shown: (lessons.data ?? []).filter((l) => !isClosedLesson(l.status)),
    title: periodTitle('day', date),
    drawn: sheetFor(me.data, tz),
    step: (by: number) => onDate(stepPeriod('day', date, by)),
    toToday: () => onDate(today),
    open: (lessonId: string) => {
      setNotice(null);
      setOpenId(lessonId);
    },
    close: () => setOpenId(null),
    closeNotice: () => setNotice(null),
  };
}
