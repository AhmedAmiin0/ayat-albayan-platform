import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { crmWrites, invalidateAll } from './crm-inbox-api';

interface Presence {
  id: string | null;
  /** Preview as another role: it marks nothing. */
  preview: boolean;
}

const seen = () => document.visibilityState === 'visible';

/**
 * Opening a gated chat tells the team «X is viewing it» once, and marks it read while the
 * window is seen (now, or when it is shown again). A failed mark is left: the next open retries.
 */
export function useCrmPresence({ id, preview }: Presence): void {
  const client = useQueryClient();
  useEffect(() => {
    if (id === null || preview) return undefined;
    const target = { id };
    const read = () =>
      crmWrites.read.mutationFn(target).then(
        () => invalidateAll(client, crmWrites.read.staleKeys(target)),
        () => undefined,
      );
    const shown = () => (seen() ? void read() : undefined);
    void crmWrites.viewing.mutationFn(target).catch(() => undefined);
    shown();
    document.addEventListener('visibilitychange', shown);
    return () => document.removeEventListener('visibilitychange', shown);
  }, [id, preview, client]);
}
