export interface MetaAppPickerProps {
  /** The picked app's id; empty for none. */
  value: string;
  onChange: (value: string) => void;
}

export interface MetaAppOption {
  value: string;
  label: string;
}
