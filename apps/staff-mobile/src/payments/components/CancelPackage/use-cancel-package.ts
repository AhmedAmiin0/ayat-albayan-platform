import { salesPackageCancelKey } from '@ab/client-core';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { z } from 'zod';
import { ApiError, t } from '@ab/mobile-kit';
import { packageCancelCheck } from '@/payments/lib/cancel-api';
import { cancelledCount } from './cancelled-count';
import type { CancelPackageProps } from './CancelPackage.types';

const codeSchema = z.object({ code: z.string() });
const messages: Record<string, string | undefined> = t.subscriptions.cancel.errors;

/** The API's 409 / 403 / 404 code in Arabic; anything else is the generic error. */
function cancelErrorText(error: unknown): string {
  const body = codeSchema.safeParse(error instanceof ApiError ? error.body : null);
  return (body.success ? messages[body.data.code] : undefined) ?? t.common.error;
}

export function useCancelPackage({ subscriptionId, cancel, stale, onDone }: CancelPackageProps) {
  const client = useQueryClient();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('');
  // Same key as the student file's check: one read serves both; a failed one only drops the line.
  const check = useQuery({
    queryKey: salesPackageCancelKey(subscriptionId),
    queryFn: () => packageCancelCheck(subscriptionId),
    enabled: open,
    retry: false,
  });
  const run = useMutation({
    mutationFn: cancel,
    onSuccess: async (answer) => {
      await Promise.all(stale.map((queryKey) => client.invalidateQueries({ queryKey })));
      setOpen(false);
      onDone?.(cancelledCount(answer));
    },
  });
  const text = reason.trim();
  return {
    open,
    setOpen,
    reason,
    setReason,
    run,
    lessons: check.data?.lessons ?? 0,
    errorText: run.isError ? cancelErrorText(run.error) : null,
    confirm: () => (run.isPending ? undefined : run.mutate(text ? { reason: text } : {})),
  };
}
