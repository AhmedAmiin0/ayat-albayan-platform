export interface Props {
  studentId: string;
  lessonId: string;
  /** The last held lesson's: its own title, and no section at all while it has none. */
  previous?: boolean;
}
