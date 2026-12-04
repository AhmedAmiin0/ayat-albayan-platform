export interface AyahStepperProps {
  label: string;
  value: number;
  onChange: (value: number) => void;
  /** Digits typed but not yet applied (null once applied), so done can apply them. */
  onPending?: (text: string | null) => void;
  disabled?: boolean;
}
