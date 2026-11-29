import { useState } from 'react';

/**
 * One idempotency key per open form (rule 8): every save, retry and second tap of this form
 * re-sends it, so the API stores one package for it whatever was changed in between.
 */
export function useFormRequestId(): string {
  const [id] = useState(() => crypto.randomUUID());
  return id;
}
