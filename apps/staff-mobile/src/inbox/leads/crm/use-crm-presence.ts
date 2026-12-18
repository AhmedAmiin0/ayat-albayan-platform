import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { AppState } from 'react-native';
import { crmWrites, invalidateAll } from './crm-api';

interface Presence {
  id: string | null;
  /** Preview as another role: it marks nothing. */
  preview: boolean;
}

/**
 * Opening a gated chat tells the team «X is viewing it» once, and marks it read while the app is
 * in front (now, or when it comes back). A failed mark is left: the next open retries.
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
    const shown = () => (AppState.currentState === 'active' ? void read() : undefined);
    void crmWrites.viewing.mutationFn(target).catch(() => undefined);
    shown();
    const change = AppState.addEventListener('change', shown);
    return () => change.remove();
  }, [id, preview, client]);
}
