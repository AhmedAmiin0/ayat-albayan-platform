import type { LessonView } from '@ab/schedule';
import { addDays, weekWindowIn, zonedPartsIn } from '@ab/time';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { currentWeekStart, t, useNow, useViewerTz } from '@ab/web-kit';
import { liveCountText, periodTitle } from '@/features/teaching/schedule';
import { myLessonsQuery, teacherMeQuery } from '@/features/teaching/teacher/api';
import { sheetFor } from '@/features/teaching/teacher/lessons/sheet-for';
import { useFollowingDay } from '@/lib/time/use-following-day';
import type { MyWeekProps } from './MyWeek.types';

export function useMyWeek({ onDay }: MyWeekProps) {
  const now = useNow();
  const tz = useViewerTz();
  const thisWeek = currentWeekStart(now, tz);
  const [week, setWeek] = useFollowingDay(thisWeek);
  const me = useQuery(teacherMeQuery);
  const lessons = useQuery(myLessonsQuery(weekWindowIn(week, tz)));
  const [openId, setOpenId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const empty = lessons.data?.length === 0;
  return {
    ...{ now, week, lessons, notice, setNotice, empty },
    today: zonedPartsIn(now, tz).date,
    title: periodTitle('week', week),
    note: t.schedule.viewerTime,
    count: liveCountText(lessons.data),
    open: lessons.data?.find((l) => l.id === openId),
    drawn: sheetFor(me.data, tz),
    step: (by: number) => setWeek(addDays(week, 7 * by)),
    toThisWeek: () => setWeek(thisWeek),
    openLesson: (lesson: LessonView) => setOpenId(lesson.id),
    close: () => setOpenId(null),
    closeNotice: () => setNotice(null),
    openDay: (date: string) => onDay?.(date),
  };
}
