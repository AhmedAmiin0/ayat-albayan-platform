export interface NameFieldProps {
  known: boolean;
  name: string;
  missing: boolean;
  onName: (name: string) => void;
}
