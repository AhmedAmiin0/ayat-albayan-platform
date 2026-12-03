import type { ReactNode } from 'react';
import type { RegistrationCheckBy, RegistrationMatch } from '@ab/shared';
import type { useRegistrationCheck } from '@/registration-check/lib/registration-check';

export interface CheckOutcomeProps {
  check: ReturnType<typeof useRegistrationCheck>;
  by: RegistrationCheckBy;
  onPick?: (m: RegistrationMatch) => void;
  /** Shown while the check has neither failed nor answered. */
  pending: ReactNode;
}
