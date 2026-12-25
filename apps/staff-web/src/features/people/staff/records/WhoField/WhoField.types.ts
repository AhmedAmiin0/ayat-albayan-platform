import type { StaffCandidate } from '@ab/shared';

export interface WhoFieldProps {
  /** Those who have an account and no file, as `useAccountChoice` reads them. */
  accounts: Accounts;
  /** The words of the first choice: somebody without an account. */
  nobody: string;
  value: StaffCandidate | null;
  onChange: (value: StaffCandidate | null) => void;
  /** What the last save found wrong with the choice. */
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
