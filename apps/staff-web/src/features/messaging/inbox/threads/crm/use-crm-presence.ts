import { invalidateKeys, startCrmPresence } from '@ab/client-core';
import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { crmWrites } from './crm-inbox-api';

interface Presence {
  id: string | null;
  /** Preview as another role: it marks nothing. */
  preview: boolean;
}

const seen = () => document.visibilityState === 'visible';

const onShown = (shown: () => void) => {
  document.addEventListener('visibilitychange', shown);
  return () => document.removeEventListener('visibilitychange', shown);
};

/** The open gated chat's presence and read mark while the browser tab is shown (client-core). */
export function useCrmPresence({ id, preview }: Presence): void {
  const client = useQueryClient();
  useEffect(() => {
    if (id === null || preview) return undefined;
    const invalidate = (keys: (readonly unknown[])[]) => invalidateKeys(client, keys);
    return startCrmPresence({ id, writes: crmWrites, invalidate, seen, onShown });
  }, [id, preview, client]);
}
