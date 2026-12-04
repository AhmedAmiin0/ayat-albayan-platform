import { t, EmptyState, ErrorState } from '@ab/mobile-kit';
import { Note } from '@/core/ui/feedback/Note';
import type { DayScheduleState } from '@/calendar/screens/DayScheduleScreen/DayScheduleScreen.types';

/** Loading, then no teachers once loaded, or a retry when the overview failed. */
export function DayListEmpty({ s }: { s: DayScheduleState }) {
  if (s.overview.isPending) return <Note>{t.common.loading}</Note>;
  if (s.overview.data) return <EmptyState title={t.booking.noTeachers} />;
  return <ErrorState onRetry={s.refetch} />;
}
