import { ErrorLine } from '@ab/mobile-kit';
import { ConflictNotice } from '@/booking';
import type { RefusalProps } from './Refusal.types';

/** Why the decision was not saved, beside the button that saves it. */
export function Refusal({ failure }: RefusalProps) {
  if (failure === null) return null;
  return failure.kind === 'conflict' ? (
    <ConflictNotice lines={failure.lines} />
  ) : (
    <ErrorLine message={failure.text} />
  );
}
