import type { ReactElement } from 'react';
import { t } from '@ab/mobile-kit';
import { MonthPane } from '@/calendar/views/MonthPane';
import { WeekPane, type WeekLesson } from '@/calendar/views/WeekPane';
import type { CalendarPeriodProps } from './CalendarPeriod.types';

type Views = Record<
  CalendarPeriodProps<WeekLesson>['period'],
  <L extends WeekLesson>(p: CalendarPeriodProps<L>) => ReactElement
>;

/** The week calendar (its blocks open the lesson) or the month (its days open the day). */
export const CALENDAR_VIEWS: Views = {
  week: ({ period: _period, read, weekNote, ...p }) => (
    <WeekPane {...p} emptyNote={weekNote ?? t.schedule.empty} updating={read.isPlaceholderData} />
  ),
  month: ({ period: _period, read, weekNote: _note, onOpen: _open, ...p }) => (
    <MonthPane
      {...p}
      emptyNote={t.teacherSchedule.noLessonsMonth}
      updating={read.isPlaceholderData}
    />
  ),
};
