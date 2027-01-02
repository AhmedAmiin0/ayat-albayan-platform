import { monthOf, monthWindowIn } from '@ab/client-core';
import { counted } from '@ab/core';
import { isClosedLesson, stepPeriod, type LessonView } from '@ab/schedule';
import { zonedPartsIn } from '@ab/time';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { t, useNow, useViewerTz } from '@ab/web-kit';
import { heldReportChip } from '@/features/reporting/reports';
import { periodTitle } from '@/features/teaching/schedule';
import { myLessonsQuery, teacherMeQuery } from '@/features/teaching/teacher/api';
import { sheetFor } from '@/features/teaching/teacher/lessons/sheet-for';
import { useFollowingDay } from '@/lib/time/use-following-day';
import type { MyMonthProps } from './MyMonth.types';

/** Cancelled and moved-away lessons stay off the month, as on the phone (one count per lesson). */
const live = (data: readonly LessonView[] | undefined) =>
  (data ?? []).filter((l) => !isClosedLesson(l.status));

/** The shown month follows the clock until she steps; ONE lessons query for the whole grid. */
export function useMyMonth({ onDay, date, onDate }: MyMonthProps) {
  const tz = useViewerTz();
  const now = useNow();
  const today = zonedPartsIn(now, tz).date;
  const [own, setOwn] = useFollowingDay(today);
  const anchor = date ?? own;
  const month = monthOf(anchor);
  const setAnchor = onDate ?? setOwn;
  const lessons = useQuery(myLessonsQuery(monthWindowIn(month, tz)));
  const me = useQuery(teacherMeQuery);
  const [openId, setOpenId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const shown = live(lessons.data);
  return {
    ...{ today, lessons, shown, openId, notice, setNotice },
    date: `${month}-01`,
    title: periodTitle('month', `${month}-01`),
    count: shown.length > 0 ? counted(t.schedule.lessonCount, shown.length) : null,
    word: heldReportChip(now),
    drawn: sheetFor(me.data, tz),
    step: (by: number) => setAnchor(stepPeriod('month', anchor, by)),
    toThisMonth: () => setAnchor(today),
    open: (lesson: LessonView) => {
      setNotice(null);
      setOpenId(lesson.id);
    },
    close: () => setOpenId(null),
    closeNotice: () => setNotice(null),
    openDay: (date: string) => onDay?.(date),
  };
}
