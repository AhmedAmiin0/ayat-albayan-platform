export interface FilterChip {
  key: string;
  /** The filter's value as the sheet names it (e.g. the channel's word). */
  label: string;
  /** Puts this one filter back on its default. */
  onClear: () => void;
}

export interface FilterChipsProps {
  /** Only the filters off their default: none draws nothing. */
  chips: readonly FilterChip[];
  testID?: string;
}
