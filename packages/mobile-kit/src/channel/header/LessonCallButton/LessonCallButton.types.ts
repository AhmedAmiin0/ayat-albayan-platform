export interface LessonCallButtonView {
  label: string;
  note: string | null;
  disabled: boolean;
  press: () => void;
}
