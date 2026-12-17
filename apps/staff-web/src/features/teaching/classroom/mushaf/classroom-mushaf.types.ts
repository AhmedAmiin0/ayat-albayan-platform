export interface ClassroomMushafInput {
  lessonId: string;
  /** The join's role once known; only the lesson's teacher saves to the report. */
  role: string | undefined;
  /** A lesson's room (a meeting has no report). */
  lesson: boolean;
}
