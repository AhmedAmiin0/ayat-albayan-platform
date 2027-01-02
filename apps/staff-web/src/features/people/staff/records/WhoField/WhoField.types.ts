import type { StaffCandidate } from '@ab/shared';

export interface WhoFieldProps {
  /** Those who have an account and no file, as `useAccountChoice` reads them. */
  accounts: Accounts;
  /** The words of the first choice: somebody without an account. */
  nobody: string;
  /** The field of the form: what was chosen, and what the last save found wrong with it. */
  field: ChosenField;
}

interface ChosenField {
  state: { value: StaffCandidate | null; meta: { errors: readonly unknown[] } };
  handleChange: (value: StaffCandidate | null) => void;
}

export interface WhoSelect extends Omit<WhoFieldProps, 'field'> {
  value: StaffCandidate | null;
  onChange: (value: StaffCandidate | null) => void;
  issues: readonly unknown[];
}

interface Accounts {
  people: readonly StaffCandidate[];
  waiting: boolean;
  failed: boolean;
  retry: () => void;
  accountOf: (who: StaffCandidate | null) => StaffCandidate | undefined;
  isGone: (who: StaffCandidate | null) => boolean;
}
