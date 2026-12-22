export interface TagAddProps {
  /** The select's or the input's accessible name. */
  label: string;
  /** null: a text input for a new tag; else a select of these tags. */
  options: readonly { value: string; label: string }[] | null;
  value: string;
  onChange: (value: string) => void;
  onAdd: () => void;
  addLabel: string;
  disabled: boolean;
}
