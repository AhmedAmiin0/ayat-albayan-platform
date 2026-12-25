import { crmPipelineKeys } from '@ab/client-core';
import type { PipelineCard } from '@ab/shared';
import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';

/**
 * The sales register dialog for a card with no family. It refreshes only the chat and lead keys
 * itself, so closing it makes the pipeline reads stale too.
 */
export function useRegister() {
  const client = useQueryClient();
  const [card, setCard] = useState<PipelineCard | null>(null);
  return {
    registering: card,
    openFor: setCard,
    close: () => {
      setCard(null);
      void client.invalidateQueries({ queryKey: crmPipelineKeys.all() });
    },
  };
}
