import { apiErrorCode } from '@ab/client-core';
import type { TimeEditResult } from '@ab/schedule';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { editLessonTime, LESSONS_KEY } from '@/features/teaching/schedule/api';
import { editBody } from '@/features/teaching/schedule/edit-time/edit-time';
import { payoutLock } from '@/features/teaching/schedule/edit-time/edit-time-text';
import { needsFollowUp, savedMessage } from '@/features/teaching/schedule/edit-time/EditTimeDone';
import type { EditTimeSaveOptions, PayoutLock } from './EditTimeForm.types';

export function useEditTimeSave(o: EditTimeSaveOptions) {
  const queryClient = useQueryClient();
  const [done, setDone] = useState<TimeEditResult | null>(null);
  // A closed payout month refused a length change: kept outside save.reset() till it is undone.
  const [lock, setLock] = useState<PayoutLock | null>(null);
  const refresh = () => queryClient.invalidateQueries({ queryKey: LESSONS_KEY });
  const expected = { expectedStartsAt: o.lesson.starts_at, expectedEndsAt: o.lesson.ends_at };
  const save = useMutation({
    mutationFn: (override?: string) =>
      editLessonTime({
        id: o.lesson.id,
        body: editBody({
          mode: o.mode,
          ...expected,
          choice: o.choice,
          reason: o.choice.reason,
          notify: o.notify,
          override,
        }),
      }),
    onSuccess: async (result) => {
      if (needsFollowUp(result)) {
        setDone(result);
        return;
      }
      await refresh();
      o.onDone(savedMessage(result));
    },
    // Someone else moved it: refresh what the drawer shows, but don't let this form overwrite them.
    onError: (error) => {
      setLock(payoutLock(error) ?? lock);
      if (apiErrorCode(error) === 'stale_time') void refresh();
    },
  });
  return { save, done, lock };
}
