import type { TeacherFilter } from '@/calendar/overview/overview';

export interface ScheduleFilterSheetProps {
  open: boolean;
  filter: TeacherFilter;
  /** A pick applies at once; the sheet stays open for the next one. */
  onFilter: (filter: TeacherFilter) => void;
  onClose: () => void;
}
