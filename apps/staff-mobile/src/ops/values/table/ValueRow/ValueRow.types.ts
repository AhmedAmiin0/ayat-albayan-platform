export interface ValueRowProps {
  label: string;
  value: string;
  editable: boolean;
  saving?: boolean;
  /** Opens the sheet. Without it the row is plain text (a value read from another page). */
  onPress?: () => void;
}
