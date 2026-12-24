import type { SchedulePeriod } from '@ab/schedule';
import type { ReactElement } from 'react';
import { t } from '@ab/mobile-kit';
import { CompactDay, MonthPane, PeriodGate, WeekPane } from '@/calendar';
import { emptyDayTitle, salesTeacher } from './sales-pane.helpers';
import type { SalesPaneProps } from './SalesPane.types';

/** Each period of the assistant's schedule. */
export const SALES_PANES: Record<SchedulePeriod, (p: SalesPaneProps) => ReactElement> = {
  day: ({ s }) => (
    <CompactDay
      lessons={s.day.data?.lessons}
      failed={s.day.isError}
      errorMessage={t.sales.loadFailed}
      onRetry={() => void s.day.refetch()}
      onOpen={s.details.open}
      refreshing={s.pull.refreshing}
      onRefresh={s.pull.onRefresh}
      emptyTitle={emptyDayTitle(s.teacherId)}
    />
  ),
  week: ({ s }) => (
    <PeriodGate read={s.range}>
      <WeekPane
        lessons={s.range.data?.lessons ?? []}
        date={s.date}
        today={s.today}
        tz={s.tz}
        teacher={salesTeacher}
        onOpen={s.details.open}
        onDay={s.openDay}
        emptyNote={t.schedule.empty}
        refreshing={s.pull.refreshing}
        onRefresh={s.pull.onRefresh}
      />
    </PeriodGate>
  ),
  month: ({ s }) => (
    <PeriodGate read={s.range}>
      <MonthPane
        lessons={s.range.data?.lessons ?? []}
        date={s.date}
        today={s.today}
        tz={s.tz}
        teacher={salesTeacher}
        onDay={s.openDay}
        emptyNote={t.teacherSchedule.noLessonsMonth}
        refreshing={s.pull.refreshing}
        onRefresh={s.pull.onRefresh}
      />
    </PeriodGate>
  ),
};
