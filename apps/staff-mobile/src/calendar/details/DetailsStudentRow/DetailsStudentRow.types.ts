import type { StaffTree as DetailsRole } from '@ab/client-core';
import type { DetailsLesson, DetailsStudent } from '@/calendar/details/details-text';

export interface DetailsStudentRowProps {
  lesson: DetailsLesson;
  student: DetailsStudent;
  role: DetailsRole;
  /** Closes the sheet before a tap navigates. */
  onLeave: () => void;
  /** This student's own file is the screen under the sheet: the name stays plain. */
  here?: boolean;
}
