export interface OptionSelectProps {
  label: string;
  options: readonly { value: string; label: string }[];
  value: string;
  onChange: (value: string) => void;
  /** The first, empty choice; none = every option is a real value. */
  placeholder?: string;
  disabled?: boolean;
  /** A Field's wiring (id, aria-describedby); without it the label names the select. */
  id?: string;
}
