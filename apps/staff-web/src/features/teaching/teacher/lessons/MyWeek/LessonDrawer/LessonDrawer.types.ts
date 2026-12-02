import type { LessonView } from '@ab/schedule';

/** The signed-in teacher's own zone and meeting link, once loaded. */
export interface DrawerTeacher {
  tz: string;
  meeting_link: string | null;
}

export interface LessonDrawerProps {
  lesson: LessonView | undefined;
  me: DrawerTeacher | undefined;
  /** The viewer's zone, used until the teacher's own is loaded. */
  tz: string;
  onClose: () => void;
  onDone: (notice: string) => void;
}
