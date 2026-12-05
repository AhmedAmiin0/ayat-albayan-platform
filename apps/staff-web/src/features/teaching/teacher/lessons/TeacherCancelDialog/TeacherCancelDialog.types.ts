export interface TeacherCancelDialogProps {
  lessonId: string;
  /** teacherCanPropose: open with no pending proposal (else the API answers 409). */
  canPropose: boolean;
  /** Proposing a new time instead closes this dialog and opens the proposal. */
  onPropose: () => void;
  onClose: () => void;
  /** Toast text after the cancel. */
  onDone: (message: string) => void;
}
