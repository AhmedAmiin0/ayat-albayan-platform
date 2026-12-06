export interface CoursePauseSheetProps {
  studentId: string;
  onClose: () => void;
  /** After the save and the re-read of the student's queries; the caller shows its toast. */
  onDone: (message: string) => void;
}
