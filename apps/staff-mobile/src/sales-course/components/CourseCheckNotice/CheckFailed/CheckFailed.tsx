import { t, ErrorState, ErrorLine } from '@ab/mobile-kit';
import { bookFailure, isCodedRefusal, ConflictNotice } from '@/booking';
import type { CheckFailedProps } from './CheckFailed.types';

/** A clash lists its lessons, a coded refusal says why, anything else offers a rerun. */
export function CheckFailed({ error, refetch, onChangeSlot, viewer }: CheckFailedProps) {
  const failure = bookFailure(error, viewer.cycle, viewer.tz);
  const message = failure.kind === 'error' ? failure.text : t.common.error;
  if (failure.kind === 'conflict') {
    return <ConflictNotice lines={failure.lines} onChangeSlot={onChangeSlot} />;
  }
  if (failure.kind !== 'duplicate' && isCodedRefusal(error)) {
    return <ErrorLine message={failure.text} />;
  }
  return <ErrorState message={message} onRetry={() => void refetch()} />;
}
