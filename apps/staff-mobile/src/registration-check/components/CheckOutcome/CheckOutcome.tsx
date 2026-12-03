import { ErrorState } from '@ab/mobile-kit';
import { RegistrationResults } from '@/registration-check/components/RegistrationResults';
import { checkErrorText } from '@/registration-check/lib/registration-check';
import type { CheckOutcomeProps } from './CheckOutcome.types';

/** A sent check: its error with a retry, its matches, else what the screen shows meanwhile. */
export function CheckOutcome({ check, by, onPick, pending }: CheckOutcomeProps) {
  if (check.isError) {
    return (
      <ErrorState message={checkErrorText(check.error)} onRetry={() => void check.refetch()} />
    );
  }
  if (check.data) return <RegistrationResults view={check.data} by={by} onPick={onPick} />;
  return pending;
}
