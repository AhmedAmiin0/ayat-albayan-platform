import type { ReactElement } from 'react';
import { t } from '@ab/mobile-kit';
import { CompactDay } from '@/calendar/compact/CompactDay';
import { MonthPane } from '@/calendar/views/MonthPane';
import { PeriodGate } from '@/calendar/views/PeriodGate';
import { WeekPane } from '@/calendar/views/WeekPane';
import type { AdminPane as Pane } from '@/calendar/screens/DayScheduleScreen/admin-period.helpers';
import { DetailedDay } from '@/calendar/screens/DayScheduleScreen/DetailedDay';
import { lessonTeacher } from './admin-pane.helpers';
import type { AdminPaneProps } from './AdminPane.types';
import { useAdminPane } from './use-admin-pane';

type Data = ReturnType<typeof useAdminPane>;

const PANES: Record<Pane, (p: AdminPaneProps, d: Data) => ReactElement> = {
  detailed: ({ s }) => <DetailedDay s={s} />,
  compact: ({ s }, d) => (
    <CompactDay
      lessons={d.day}
      failed={s.overview.isError}
      onRetry={d.refresh}
      onOpen={s.details.open}
      refreshing={s.overview.isRefetching}
      onRefresh={d.refresh}
      emptyTitle={t.teacherSchedule.noLessonsDay}
    />
  ),
  week: ({ s }, d) => (
    <PeriodGate read={s.overview}>
      <WeekPane
        lessons={d.week}
        date={s.date}
        today={s.today}
        tz={s.tz}
        windows={d.windows}
        teacher={lessonTeacher}
        onOpen={s.details.open}
        onDay={s.openDay}
        emptyNote={t.schedule.empty}
        refreshing={s.overview.isRefetching}
        onRefresh={d.refresh}
      />
    </PeriodGate>
  ),
  month: ({ s }, d) => (
    <PeriodGate read={s.month}>
      <MonthPane
        lessons={d.month}
        date={s.date}
        today={s.today}
        tz={s.tz}
        teacher={d.monthTeacher}
        onDay={s.openDay}
        emptyNote={t.teacherSchedule.noLessonsMonth}
        refreshing={s.month.isRefetching}
        onRefresh={d.refresh}
      />
    </PeriodGate>
  ),
};

/** The admin's period: the detailed or compact day, the week or the month calendar. */
export function AdminPane(props: AdminPaneProps) {
  const d = useAdminPane(props);
  return PANES[props.s.pane](props, d);
}
