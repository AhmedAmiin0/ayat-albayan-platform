import { useState } from 'react';
import type { UnpaidCancel } from './use-unpaid-cancel.types';

/** The unpaid package being cancelled from the failed save's alert. */
export function useUnpaidCancel(clearFailure: () => void): UnpaidCancel {
  const [id, setId] = useState<string | null>(null);
  const close = () => setId(null);
  const done = () => {
    close();
    clearFailure();
  };
  return { id, ask: setId, close, done };
}
