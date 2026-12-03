import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { sendGateQuery } from '@/features/messaging/messaging/api';
import { useGateSwitch } from '@/features/messaging/messaging/gate-api';
import { sendingChip } from '@/features/messaging/messaging/sending-chip';
import type { MessagingSwitchProps } from './MessagingSwitch.types';

export function useMessagingSwitch({ settings }: MessagingSwitchProps) {
  const queryClient = useQueryClient();
  const gate = useQuery(sendGateQuery);
  const [confirming, setConfirming] = useState<'on' | 'off' | null>(null);
  const save = useGateSwitch({
    onSaved: async () => {
      setConfirming(null);
      await queryClient.invalidateQueries({ queryKey: sendGateQuery.queryKey });
    },
  });
  return {
    gate: gate.data,
    enabled: settings.messaging_enabled,
    chip: sendingChip(settings.messaging_enabled, gate.data),
    confirming,
    saving: save.isPending,
    failed: save.isError,
    showError: save.isError && !confirming,
    ask: (next: NonNullable<typeof confirming>) => {
      save.reset();
      setConfirming(next);
    },
    close: () => setConfirming(null),
    send: (sending: boolean) => save.mutate({ sending }),
  };
}
