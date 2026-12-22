export interface BulkPickerProps {
  label: string;
  options: readonly { value: string; label: string }[];
  value: string;
  onChange: (value: string) => void;
  onApply: () => void;
  disabled: boolean;
}
