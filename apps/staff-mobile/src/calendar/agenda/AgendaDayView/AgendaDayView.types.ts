import type { LessonView } from '@ab/schedule';
import type { AgendaDay } from '@/calendar/agenda/agenda';

export interface AgendaDayViewProps {
  day: AgendaDay;
  /** Today on the Riyadh calendar. */
  today: boolean;
  /** The day's faint availability line (agenda.availabilityLine), or null. */
  available: string | null;
  onReschedule: (lesson: LessonView) => void;
  /** Absent for a teacher's own calendar. */
  onEditTime?: (lesson: LessonView) => void;
  /** A tap on a lesson row opens its details sheet. */
  onOpen?: (lesson: LessonView) => void;
}
