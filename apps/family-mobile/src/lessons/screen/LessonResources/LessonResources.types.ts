export interface LessonResourcesProps {
  studentId: string;
  lessonId: string;
  /** The last held lesson's: its own title, and no section at all while it has none. */
  previous?: boolean;
  /** No section at all while the lesson has none (a past lesson's page). */
  quiet?: boolean;
}
