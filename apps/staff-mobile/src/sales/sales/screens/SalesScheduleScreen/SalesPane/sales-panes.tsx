import type { SchedulePeriod } from '@ab/schedule';
import type { ReactElement } from 'react';
import { t } from '@ab/mobile-kit';
import { CalendarPeriod, CompactDay } from '@/calendar';
import { emptyDayTitle, salesCalendar } from './sales-pane.helpers';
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
  week: ({ s }) => <CalendarPeriod period="week" {...salesCalendar(s)} />,
  month: ({ s }) => <CalendarPeriod period="month" {...salesCalendar(s)} />,
};
