import { AUTOSAVE_MS } from '@ab/shared';
import { useEffect, useState } from 'react';
import { keepStoredDraft } from './draft-storage';

interface KeptEditInput {
  id: string;
  /** While «تعديل» is open on a sent report; a draft is kept by its autosave instead. */
  enabled: boolean;
  body: string;
}

/**
 * Corrections to a sent report are not saved until sent, so the phone keeps them against the sent
 * copy (the base): a killed app or a stray back loses nothing, and useStoredDraft puts them back
 * when edit is opened again.
 */
export function useKeptEdit({ id, enabled, body }: KeptEditInput): void {
  const [base] = useState(body);
  useEffect(() => {
    if (!enabled || body === base) return undefined;
    const timer = setTimeout(() => void keepStoredDraft(id, { body, base }), AUTOSAVE_MS);
    return () => clearTimeout(timer);
  }, [id, enabled, body, base]);
}
