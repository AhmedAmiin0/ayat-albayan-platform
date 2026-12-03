export interface PickerRecentProps {
  recent: readonly number[];
  picked: readonly number[];
  onPick: (surah: number) => void;
}
