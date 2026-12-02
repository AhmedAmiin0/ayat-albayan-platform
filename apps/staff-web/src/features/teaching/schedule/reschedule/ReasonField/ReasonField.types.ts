export interface ReasonFieldProps {
  label: string;
  reason: string;
  missing: boolean;
  onChange: (reason: string) => void;
}
