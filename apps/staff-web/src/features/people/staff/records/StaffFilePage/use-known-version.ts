import { apiErrorCode } from '@ab/client-core';
import type { StaffFile } from '@ab/shared';
import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { staffFile } from '@/features/people/staff/api';

/**
 * The version a dialog was opened on. The page follows what others write, so the version it shows
 * would pass over their change unseen; this one moves on only after the server refused it.
 */
export function useKnownVersion({ id, version }: StaffFile) {
  const client = useQueryClient();
  const [known, setKnown] = useState(version);
  /** For a write's own `onError`: by then useHrWrite has read the file again. */
  function moveOn(error: unknown): void {
    if (apiErrorCode(error) !== 'changed') return;
    setKnown(client.getQueryData<StaffFile>(staffFile(id).queryKey)?.version ?? known);
  }
  return { known, moveOn };
}
