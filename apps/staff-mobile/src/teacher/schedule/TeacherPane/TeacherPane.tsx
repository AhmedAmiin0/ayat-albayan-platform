import type { SchedulePeriod } from '@ab/schedule';
import type { ReactElement } from 'react';
import { t } from '@ab/mobile-kit';
import { MonthPane, PeriodGate, WeekPane } from '@/calendar';
import { TeacherDay } from '@/teacher/schedule/TeacherDay';
import { ownName } from './teacher-pane.helpers';
import type { TeacherPaneProps } from './TeacherPane.types';

const PANES: Record<SchedulePeriod, (p: TeacherPaneProps) => ReactElement> = {
  day: ({ s }) => <TeacherDay s={s} />,
  week: ({ s }) => (
    <PeriodGate read={s.lessons}>
      <WeekPane
        lessons={s.shown}
        date={s.date}
        today={s.today}
        tz={s.tz}
        teacher={ownName}
        onOpen={s.details.open}
        onDay={s.openDay}
        emptyNote={t.teacherDash.noLessonsWeek}
        refreshing={s.pull.refreshing}
        onRefresh={s.pull.onRefresh}
      />
    </PeriodGate>
  ),
  month: ({ s }) => (
    <PeriodGate read={s.lessons}>
      <MonthPane
        lessons={s.shown}
        date={s.date}
        today={s.today}
        tz={s.tz}
        teacher={ownName}
        onDay={s.openDay}
        emptyNote={t.teacherSchedule.noLessonsMonth}
        refreshing={s.pull.refreshing}
        onRefresh={s.pull.onRefresh}
      />
    </PeriodGate>
  ),
};

/** Her period: the day's agenda, the week or the month calendar. */
export function TeacherPane(props: TeacherPaneProps) {
  return PANES[props.s.period](props);
}
