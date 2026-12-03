import type { TeacherAgenda } from '@/calendar/overview/overview';

export interface TeacherHeaderProps {
  agenda: TeacherAgenda;
  /** Day view: the day's windows as a faint line. */
  showWindows: boolean;
}
