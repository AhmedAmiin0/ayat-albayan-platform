export interface KindSelectProps {
  value: string;
  onChange: (kind: string) => void;
  /** An existing field keeps its kind. */
  disabled: boolean;
  kinds: readonly { value: string; label: string }[];
}
