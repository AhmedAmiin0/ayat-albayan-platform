import type { CancelBy, RescheduleScope } from '@ab/schedule';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { cancelLesson, lessonErrorText, LESSONS_KEY } from '@/features/teaching/schedule/api';
import { cancelDone, cancelTitle } from './cancel-done';
import type { CancelFormProps, CancelFormState } from './CancelForm.types';

/** Package consumption is the API's call: teacher/admin never, student per setting (R-SCH-07). */
export function useCancelForm({ lesson, onDone, correction }: CancelFormProps): CancelFormState {
  const queryClient = useQueryClient();
  const [scope, setScope] = useState<RescheduleScope>('one');
  const [by, setBy] = useState<CancelBy>(correction ?? 'admin');
  const [reason, setReason] = useState('');
  const [missing, setMissing] = useState(false);
  const correcting = Boolean(correction);
  const cancel = useMutation({
    mutationFn: () => cancelLesson({ id: lesson.id, body: { scope, by, reason: reason.trim() } }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: LESSONS_KEY });
      onDone(cancelDone(correcting, scope));
    },
  });
  return {
    title: cancelTitle(correcting),
    scope,
    setScope,
    by,
    setBy,
    reason,
    onReason: (value) => {
      setReason(value);
      setMissing(false);
    },
    missing,
    pending: cancel.isPending,
    error: cancel.isError ? lessonErrorText(cancel.error) : null,
    onSubmit: (e) => {
      e.preventDefault();
      if (reason.trim()) cancel.mutate();
      else setMissing(true);
    },
  };
}
