import type { StaffCandidate } from '@ab/shared';

export interface WhoFieldProps {
  /** Those who have an account and no file, as `useStaffCandidates` reads them. */
  accounts: Accounts;
  /** The words of the first choice: somebody without an account. */
  nobody: string;
  value: string;
  onChange: (value: string) => void;
}

interface Accounts {
  people: readonly StaffCandidate[];
  waiting: boolean;
  failed: boolean;
  retry: () => void;
  chosen: (key: string) => StaffCandidate | undefined;
}
