import type { InputHTMLAttributes } from 'react';

export interface ExpenseTextProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  /** Amounts and dates are typed left to right; free text follows the page. */
  input?: Pick<InputHTMLAttributes<HTMLInputElement>, 'type' | 'inputMode' | 'dir'>;
  error?: string | undefined;
  required?: boolean;
}
