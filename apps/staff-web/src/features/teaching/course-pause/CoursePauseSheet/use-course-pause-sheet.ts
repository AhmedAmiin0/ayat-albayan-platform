import { checkedRouteForm, coursePauseErrorCode } from '@ab/client-core';
import { COURSE_PAUSE_REASON_MAX, coursePauseRoutes } from '@ab/shared';
import { riyadhToday } from '@ab/time';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useSelector } from '@tanstack/react-form';
import { useId } from 'react';
import { t, useAppForm } from '@ab/web-kit';
import {
  coursePausePreviewQuery,
  startCoursePause,
  useInvalidatePause,
} from '@/features/teaching/course-pause/api';
import {
  draftIssue,
  draftOn,
  draftProblem,
  pauseMessages,
  startBody,
  type PauseDraft,
} from '@/features/teaching/course-pause/pause-form';
import type { CoursePauseSheetProps } from './CoursePauseSheet.types';

const noIssues = () => [];

interface Asked {
  studentId: string;
  draft: PauseDraft;
  today: string;
}

/** The preview's refusal blocks the confirm: another student shares the course (R-SCH-14). */
function useIsShared({ studentId, draft, today }: Asked): boolean {
  const ask = { studentId, from: draft.from, until: draft.until || null };
  const isValid = draftProblem(draft, today) === null;
  const preview = useQuery({ ...coursePausePreviewQuery(ask), enabled: isValid });
  return coursePauseErrorCode(preview.error) === 'course_unattributed';
}

/** From defaults to Riyadh today; empty until means until resumed; no WhatsApp is sent. */
export function useCoursePauseSheet({ studentId, onDone }: CoursePauseSheetProps) {
  const today = riyadhToday(); // academy day (docs/34 b): the API's pause days are Riyadh days
  const invalidate = useInvalidatePause(studentId);
  const start = useMutation({
    mutationFn: (body: ReturnType<typeof startBody>) => startCoursePause(studentId, body),
    onSuccess: async () => {
      await invalidate();
      onDone(t.coursePause.done);
    },
  });
  const form = useAppForm(
    checkedRouteForm({
      route: coursePauseRoutes.start,
      defaultValues: draftOn(today),
      send: start.mutateAsync,
      check: noIssues,
      toBody: startBody,
    }),
  );
  const draft = useSelector(form.store, (s) => s.values);
  const isShared = useIsShared({ studentId, draft, today });
  const issueAt =
    (field: 'from' | 'until') =>
    ({ fieldApi }: { fieldApi: { form: { state: { values: PauseDraft } } } }) =>
      draftIssue({ draft: fieldApi.form.state.values, today, field });
  const messages = pauseMessages();
  const date = { type: 'date', dir: 'ltr', messages } as const;
  const words = t.coursePause;
  return {
    form,
    formId: useId(),
    today,
    draft,
    fields: {
      from: { ...date, min: today, label: words.from },
      until: { ...date, min: draft.from || today, label: words.until, hint: words.untilHint },
      reason: { label: words.reason, hint: words.reasonHint, maxLength: COURSE_PAUSE_REASON_MAX },
    },
    blocked: draftProblem(draft, today) !== null || isShared,
    checkFrom: issueAt('from'),
    checkUntil: issueAt('until'),
  };
}
