import { useScheduleView } from '@ab/client-core';
import type { SchedulePeriod } from '@ab/schedule';
import { zonedPartsIn } from '@ab/time';
import { useNow, useViewerTz } from '@ab/web-kit';
import { teacherScheduleView } from '@/features/teaching/teacher/schedule/teacher-schedule-view';
import { useFollowingDay } from '@/lib/time/use-following-day';
import type { TeacherCalendarProps } from './TeacherCalendar.types';

export function useTeacherCalendar({ period: asked, onPeriod }: TeacherCalendarProps) {
  const saved = useScheduleView(teacherScheduleView, 'period');
  const today = zonedPartsIn(useNow(), useViewerTz()).date;
  const [day, setDay] = useFollowingDay(today);
  const choose = (to: SchedulePeriod) => {
    teacherScheduleView.getState().setPeriod(to);
    onPeriod(to);
  };
  return {
    period: asked ?? saved,
    day,
    choose,
    setDay,
    openDay: (date: string) => {
      setDay(date);
      choose('day');
    },
  };
}
