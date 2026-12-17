export interface OpenLessonRoom {
  join: (lessonId: string) => void;
  busy: boolean;
  /** Why the last join was refused (outside the window, or anything else). */
  error: string | null;
}
