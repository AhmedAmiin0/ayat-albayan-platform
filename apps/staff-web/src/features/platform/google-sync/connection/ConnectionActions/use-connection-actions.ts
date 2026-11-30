import { useMutation, useQueryClient } from '@tanstack/react-query';
import { t } from '@ab/web-kit';
import { useState } from 'react';
import {
  disconnectGoogle,
  getConnectUrl,
  googleStatusQuery,
} from '@/features/platform/google-sync/google-api';
import type { ConnectionActionsProps } from './ConnectionActions.types';

const s = t.googleSync.connection;

export function useConnectionActions({ status, onNote }: ConnectionActionsProps) {
  const queryClient = useQueryClient();
  const [confirming, setConfirming] = useState(false);
  const connect = useMutation({
    mutationFn: getConnectUrl,
    onSuccess: ({ url }) => window.location.assign(url),
  });
  const disconnect = useMutation({
    mutationFn: disconnectGoogle,
    onSuccess: (next) => {
      queryClient.setQueryData(googleStatusQuery.queryKey, next);
      setConfirming(false);
      onNote(s.disconnected);
    },
  });
  const linked = status.connection.status !== 'disconnected';
  const busy = connect.isPending || connect.isSuccess;
  const idleLabel = linked ? s.reconnect : s.connect;
  return {
    connect,
    disconnect,
    confirming,
    setConfirming,
    linked,
    busy,
    canConnect: status.configured && !busy,
    connectLabel: busy ? s.connecting : idleLabel,
  };
}
