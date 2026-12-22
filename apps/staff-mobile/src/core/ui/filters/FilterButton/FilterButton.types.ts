export interface FilterButtonProps {
  /** How many filters are off their default: a badge on the icon, and in the spoken name. */
  count: number;
  onPress: () => void;
  testID?: string;
}
