import { invalidateKeys, startCrmPresence } from '@ab/client-core';
import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { AppState } from 'react-native';
import { crmWrites } from './crm-api';

interface Presence {
  id: string | null;
  /** Preview as another role: it marks nothing. */
  preview: boolean;
}

const seen = () => AppState.currentState === 'active';

const onShown = (shown: () => void) => {
  const change = AppState.addEventListener('change', shown);
  return () => change.remove();
};

/** The open gated chat's presence and read mark while the app is in front (client-core). */
export function useCrmPresence({ id, preview }: Presence): void {
  const client = useQueryClient();
  useEffect(() => {
    if (id === null || preview) return undefined;
    const invalidate = (keys: (readonly unknown[])[]) => invalidateKeys(client, keys);
    return startCrmPresence({ id, writes: crmWrites, invalidate, seen, onShown });
  }, [id, preview, client]);
}
