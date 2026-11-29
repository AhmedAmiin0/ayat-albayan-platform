export interface StudentSearchProps {
  initial: string;
  onSearch: (term: string) => void;
  /** Search while typing (300 ms after the last key) instead of only on Enter / the icon. */
  live?: boolean;
}
