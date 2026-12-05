import { mappedRouteForm, useServerNow } from '@ab/client-core';
import { lessonProposeRoutes, type LessonProposalRequest } from '@ab/schedule';
import { zonedPartsIn } from '@ab/time';
import { useSelector } from '@tanstack/react-form';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { clockDir, t, useAppForm, useClock } from '@ab/web-kit';
import { LESSON_ERROR_TEXT, LESSONS_KEY } from '@/features/teaching/schedule';
import { proposeLesson } from '@/features/teaching/teacher/api';
import { draftIssues, proposalBody } from './propose-draft';
import type { ProposeFormProps } from './ProposeForm.types';

/** A refusal with no word of its own, or no answer, reads the generic error as before. */
const messages = {
  ...LESSON_ERROR_TEXT,
  noAnswer: t.common.error,
  savedUnread: t.common.error,
};

/** Date and time in the teacher's zone, never free text (rule 6); the admin checks conflicts. */
export function useProposeForm({ lesson, tz, onDone }: ProposeFormProps) {
  const queryClient = useQueryClient();
  const clock = useClock();
  const today = zonedPartsIn(useServerNow(), tz).date;
  const start = zonedPartsIn(new Date(lesson.starts_at), tz);
  const send = useMutation({
    mutationFn: (body: LessonProposalRequest) => proposeLesson({ id: lesson.id, body }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: LESSONS_KEY });
      onDone(t.teacherDash.propose.sent);
    },
    // A 409 proposal_pending: re-read, so the card stops offering it before the 30 s poll.
    onError: () => queryClient.invalidateQueries({ queryKey: LESSONS_KEY }),
  });
  const form = useAppForm(
    mappedRouteForm({
      route: lessonProposeRoutes.propose,
      defaultValues: { date: start.date, time: start.time, note: '' },
      send: send.mutateAsync,
      check: draftIssues,
      toBody: (draft) => proposalBody(draft, tz),
    }),
  );
  const noDate = useSelector(form.store, (s) => s.values.date === '');
  return { form, today, clockDir: clockDir(clock), noDate, messages };
}
