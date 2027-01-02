import { periodWindow } from '@ab/schedule';
import { RIYADH_TZ } from '@ab/time';
import { usePullRefresh, useNow, useScreenFocused } from '@ab/mobile-kit';
import {
  headerLine,
  teacherScheduleView,
  useLessonDetails,
  useSchedulePeriod,
  viewerToday,
} from '@/calendar';
import { useClockCycle, useViewerTz, zoneNote } from '@/core/lib/clock';
import { useMyAvailability, useMyLessons, useTeacherMe } from '@/teacher/lib/queries';
import { visibleLessons } from '@/today';

/**
 * Her day, week or month in her own days and clock (docs/34), read once per period and polled
 * while in front (docs/48); she reads only her own lessons. The last period is remembered.
 */
export function useTeacherScheduleScreen() {
  const cycle = useClockCycle();
  const tz = useViewerTz();
  const now = useNow();
  const p = useSchedulePeriod(teacherScheduleView, { today: viewerToday(now, tz) });
  const lessons = useMyLessons(periodWindow(p.period, p.date, tz), useScreenFocused(), true);
  const me = useTeacherMe();
  const grid = useMyAvailability(me.data?.id);
  return {
    ...p,
    tz,
    now,
    lessons,
    shown: visibleLessons(lessons.data ?? []),
    grid: grid.data ?? [],
    teacherTz: me.data?.tz ?? RIYADH_TZ,
    details: useLessonDetails(lessons.data),
    pull: usePullRefresh(() => Promise.all([lessons.refetch(), grid.refetch()])),
    subtitle: headerLine([zoneNote(tz)], lessons, { cycle, tz }),
    openDay: (date: string) => {
      p.setDate(date);
      p.setPeriod('day');
    },
  };
}
