export interface SelectOption {
  value: string;
  label: string;
}

export interface OptionSelectProps {
  label: string;
  value: string;
  options: readonly SelectOption[];
  onChange: (value: string) => void;
}
