export interface LessonCallButtonView {
  label: string;
  note: string | null;
  noteId: string;
  disabled: boolean;
  press: () => void;
}
