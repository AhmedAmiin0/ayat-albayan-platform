import type { ReactElement } from 'react';
import { EmptyState, ErrorState, Note, t } from '@ab/mobile-kit';
import type { EmptyKind } from '@/calendar/screens/DayScheduleScreen/day-schedule.helpers';

/** What an empty detailed day shows for each state. */
export const DETAILED_EMPTY: Record<EmptyKind, (retry: () => void) => ReactElement> = {
  loading: () => <Note>{t.common.loading}</Note>,
  none: () => <EmptyState title={t.booking.noTeachers} />,
  error: (retry) => <ErrorState onRetry={retry} />,
};
