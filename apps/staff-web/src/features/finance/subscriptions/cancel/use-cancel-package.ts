import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState, type SubmitEvent } from 'react';
import type { CancelBody } from './CancelPackageDialog';

interface CancelOptions {
  cancel: (body: CancelBody) => Promise<unknown>;
  staleKey: readonly unknown[];
  onDone: () => void;
}

export function useCancelPackage({ cancel, staleKey, onDone }: CancelOptions) {
  const queryClient = useQueryClient();
  const [reason, setReason] = useState('');
  const run = useMutation({
    mutationFn: cancel,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: staleKey });
      onDone();
    },
  });
  const submit = (e: SubmitEvent) => {
    e.preventDefault();
    const text = reason.trim();
    run.mutate(text ? { reason: text } : {});
  };
  return { reason, setReason, run, submit };
}
