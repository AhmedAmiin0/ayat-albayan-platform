import { useScheduleView } from '@ab/client-core';
import type { LessonView } from '@ab/schedule';
import { periodWindow } from '@ab/schedule';
import { zonedPartsIn } from '@ab/time';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useNow, useViewerTz } from '@ab/web-kit';
import { monthQuery, overviewQuery, proposalsQuery } from '@/features/teaching/schedule/api';
import type { ScheduleSearch } from '@/features/teaching/schedule/filters/search';
import {
  adminNav,
  adminScheduleView,
  resolveView,
  shownOf,
} from '@/features/teaching/schedule/view';
import { MODE, OVERVIEW_WINDOW } from './week-schedule.helpers';
import type { WeekScheduleProps } from './WeekSchedule.types';

/** What a write did; without a time of its own it stays as long as any toast. */
interface Notice {
  message: string;
  duration: number | undefined;
}

function useSaved() {
  return {
    period: useScheduleView(adminScheduleView, 'period'),
    dayStyle: useScheduleView(adminScheduleView, 'dayStyle'),
    weekStyle: useScheduleView(adminScheduleView, 'weekStyle'),
  };
}

export function useWeekSchedule({ search, onSearch }: WeekScheduleProps) {
  const now = useNow();
  const tz = useViewerTz();
  const today = zonedPartsIn(now, tz).date;
  const view = resolveView(search, { saved: useSaved(), today });
  const isMonth = view.period === 'month';
  const window = OVERVIEW_WINDOW[view.period](view.date, tz);
  const overview = useQuery({ ...overviewQuery(window), enabled: !isMonth });
  const month = useQuery({ ...monthQuery(periodWindow('month', view.date, tz)), enabled: isMonth });
  const proposals = useQuery(proposalsQuery);
  const [openId, setOpenId] = useState<string | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const patch = (p: Partial<ScheduleSearch>) => onSearch({ ...search, ...p });
  const nav = adminNav({ view, today, store: adminScheduleView, patch });
  // A proposal's lesson may sit in another week than the one on screen.
  const lessons = [...(overview.data?.lessons ?? []), ...(proposals.data ?? [])];
  return {
    now,
    today,
    view,
    overview,
    month,
    nav,
    patch,
    notice,
    say: (message: string, duration?: number) => setNotice({ message, duration }),
    mode: MODE[view.period](view),
    shown: isMonth ? null : shownOf(overview.data, search).shown,
    open: lessons.find((l) => l.id === openId),
    openLesson: (lesson: LessonView) => setOpenId(lesson.id),
    closeLesson: () => setOpenId(null),
    closeNotice: () => setNotice(null),
  };
}
