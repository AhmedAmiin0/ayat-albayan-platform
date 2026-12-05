import { checkedRouteForm } from '@ab/client-core';
import { coursePauseRoutes } from '@ab/shared';
import { riyadhToday } from '@ab/time';
import { useMutation } from '@tanstack/react-query';
import { useSelector } from '@tanstack/react-form';
import { useId } from 'react';
import { t, useAppForm } from '@ab/web-kit';
import { changePauseUntil, useInvalidatePause } from '@/features/teaching/course-pause/api';
import { untilIssue } from '@/features/teaching/course-pause/pause-form';
import type { ChangeUntilDialogProps } from './ChangeUntilDialog.types';

const noIssues = () => [];
const toBody = (value: { untilDate: string }) => ({ untilDate: value.untilDate || null });

/** A refusal the pause has no word for reads its generic line, as before. */
function untilMessages() {
  const words = t.coursePause.errors;
  return { ...words, error: words.generic, noAnswer: words.generic, savedUnread: words.generic };
}

/** One date (empty means until resumed), PATCH course-pause/until. */
export function useChangeUntilDialog({ studentId, pause, onDone }: ChangeUntilDialogProps) {
  const invalidate = useInvalidatePause(studentId);
  const save = useMutation({
    mutationFn: (untilDate: string | null) => changePauseUntil(studentId, untilDate),
    onSuccess: async () => {
      await invalidate();
      onDone(t.coursePause.saved);
    },
  });
  const form = useAppForm(
    checkedRouteForm({
      route: coursePauseRoutes.until,
      defaultValues: { untilDate: pause.until_date ?? '' },
      send: (body) => save.mutateAsync(body.untilDate),
      check: noIssues,
      toBody,
    }),
  );
  const until = useSelector(form.store, (s) => s.values.untilDate);
  const today = riyadhToday(); // academy day (docs/34 b): the API's pause days are Riyadh days
  return {
    form,
    formId: useId(),
    messages: untilMessages(),
    min: pause.from_date > today ? pause.from_date : today,
    wrong: untilIssue(until, pause.from_date) !== undefined,
    check: ({ value }: { value: string }) => untilIssue(value, pause.from_date),
  };
}
