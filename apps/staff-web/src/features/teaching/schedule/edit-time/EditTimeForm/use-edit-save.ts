import { apiErrorCode } from '@ab/client-core';
import type { LessonTimeEdit, TimeEditResult } from '@ab/schedule';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { conflictsOf, editLessonTime, LESSONS_KEY } from '@/features/teaching/schedule/api';
import { payoutLock } from '@/features/teaching/schedule/edit-time/edit-time-text';
import { needsFollowUp, savedMessage } from '@/features/teaching/schedule/edit-time/EditTimeDone';
import type { EditTimeFormProps, PayoutLock } from './EditTimeForm.types';

export const isStale = (e: unknown) => apiErrorCode(e) === 'stale_time';

/** A clash, a closed payout month and a stale time keep their own notices, not the form line. */
const shownApart = (e: unknown) => conflictsOf(e) !== null || payoutLock(e) !== null || isStale(e);

export function keepApart(e: unknown): void {
  if (!shownApart(e)) throw e;
}

export function useSave({ lesson, onDone }: EditTimeFormProps) {
  const queryClient = useQueryClient();
  const [done, setDone] = useState<TimeEditResult | null>(null);
  // Kept outside the mutation's reset until the length is back.
  const [lock, setLock] = useState<PayoutLock | null>(null);
  const save = useMutation({
    mutationFn: (body: LessonTimeEdit) => editLessonTime({ id: lesson.id, body }),
    onSuccess: async (result) => {
      if (needsFollowUp(result)) {
        setDone(result);
        return;
      }
      await queryClient.invalidateQueries({ queryKey: LESSONS_KEY });
      onDone(savedMessage(result));
    },
    // Someone else moved it: refresh what the drawer shows, but never overwrite their edit.
    onError: (error) => {
      setLock(payoutLock(error) ?? lock);
      if (isStale(error)) void queryClient.invalidateQueries({ queryKey: LESSONS_KEY });
    },
  });
  return { save, done, lock };
}
