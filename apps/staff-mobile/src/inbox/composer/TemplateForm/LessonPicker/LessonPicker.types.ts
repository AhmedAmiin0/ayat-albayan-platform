export interface LessonPickerProps {
  /** One pill per lesson, labelled with its time in the lesson's own tz. */
  items: readonly { value: string; label: string }[];
  value: string;
  onPick: (id: string) => void;
}
