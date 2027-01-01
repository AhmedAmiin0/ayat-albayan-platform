import type { SchedulePeriod } from '@ab/schedule';
import type { ReactNode } from 'react';
import { MyWeek } from '@/features/teaching/teacher/lessons/MyWeek';
import { MyDay } from '@/features/teaching/teacher/schedule/MyDay';
import { MyMonth } from '@/features/teaching/teacher/schedule/MyMonth';
import type { PeriodPage } from './TeacherCalendar.types';

export const PERIODS: Readonly<Record<SchedulePeriod, (page: PeriodPage) => ReactNode>> = {
  day: (page) => <MyDay toggle={page.toggle} date={page.day} onDate={page.onDate} />,
  week: (page) => (
    <MyWeek toggle={page.toggle} date={page.day} onDate={page.onDate} onDay={page.onDay} />
  ),
  month: (page) => (
    <MyMonth toggle={page.toggle} date={page.day} onDate={page.onDate} onDay={page.onDay} />
  ),
};
