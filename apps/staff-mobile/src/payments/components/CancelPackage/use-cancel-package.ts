import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { z } from 'zod';
import { ApiError, t, type, useTheme } from '@ab/mobile-kit';
import { useSharedCourse } from '@/core/lib/course-shared';
import { cancelBody } from './cancel-body';
import { cancelledCount } from './cancelled-count';
import type { CancelPackageProps } from './CancelPackage.types';
import { useCancelCheck } from './use-cancel-check';

const codeSchema = z.object({ code: z.string() });
const hasLessons = (error: unknown): boolean =>
  error instanceof ApiError &&
  z.object({ code: z.literal('has_lessons') }).safeParse(error.body).success;
const messages: Record<string, string | undefined> = t.subscriptions.cancel.errors;

/**
 * The API's 409 / 403 / 404 code in Arabic; anything else is the generic error. A has_lessons the
 * refetched check no longer blocks means the booked count moved: confirm again.
 */
function cancelErrorText(error: unknown, allowed: boolean): string {
  if (hasLessons(error) && allowed) return t.subscriptions.cancel.lessonsChanged;
  const body = codeSchema.safeParse(error instanceof ApiError ? error.body : null);
  return (body.success ? messages[body.data.code] : undefined) ?? t.common.error;
}

export function useCancelPackage({ subscriptionId, cancel, stale, onDone }: CancelPackageProps) {
  const client = useQueryClient();
  const { color } = useTheme();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('');
  const check = useCancelCheck(subscriptionId, open);
  const run = useMutation({
    mutationFn: cancel,
    onSuccess: async (answer) => {
      await Promise.all(stale.map((queryKey) => client.invalidateQueries({ queryKey })));
      setOpen(false);
      onDone?.(cancelledCount(answer));
    },
    onError: async (error) => {
      if (hasLessons(error)) await check.refetch();
    },
  });
  const shared = useSharedCourse();
  const refusal = () => shared.textOf(run.error) ?? cancelErrorText(run.error, check.isFree);
  const idle = !run.isPending && !check.isHeld;
  return {
    c: t.subscriptions.cancel,
    warn: { fontFamily: type.ui[500], fontSize: type.size.sm, color: color.bad },
    lessonsText: check.line,
    open,
    setOpen,
    reason,
    setReason,
    run,
    errorText: run.isError ? refusal() : null,
    checking: check.isHeld,
    confirm: () => (idle ? run.mutate(cancelBody({ reason, booked: check.booked })) : undefined),
  };
}
