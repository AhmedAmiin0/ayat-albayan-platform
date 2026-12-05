export interface JuzPickerSheetProps {
  title: string;
  /** The juz this track already has. */
  taken: readonly number[];
  /** Juz parts the form can still add; more ticked than this are not added. */
  room: number;
  onCancel: () => void;
  /** The ticked juz in pick order. */
  onDone: (juz: number[]) => void;
}
