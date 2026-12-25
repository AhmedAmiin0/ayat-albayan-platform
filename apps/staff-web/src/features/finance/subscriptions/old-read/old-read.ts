import { t } from '@ab/web-kit';
import type { ReadState } from './old-read.types';

/** Why the figures on screen are old, or null: they could not be read again. */
export function whyOld(
  { isError, isPaused }: ReadState,
  failed: string = t.common.error,
): string | null {
  if (isPaused) return t.mobileFinance.offline;
  return isError ? failed : null;
}

/** Money is booked on these figures only: read, and not being read again. */
export const isCurrent = ({ isSuccess, fetchStatus }: ReadState): boolean =>
  isSuccess && fetchStatus === 'idle';
