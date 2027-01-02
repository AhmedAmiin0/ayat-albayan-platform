export interface LessonNotesProps {
  notes: readonly string[];
  /** Leads to the request of a family that waits for an answer; null when none does. */
  onAnswer: (() => void) | null;
}
