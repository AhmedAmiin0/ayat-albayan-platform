/** One juz in the picker; `label` is the row's spoken name (number, name, on-track tag). */
export interface JuzRowView {
  juz: number;
  item: string;
  name: string;
  /** Already on this track: shown ticked, not pickable. */
  taken: boolean;
  checked: boolean;
  label: string;
}

export interface JuzRowProps {
  row: JuzRowView;
  onPick: (juz: number) => void;
}
