import { mappedRouteForm } from '@ab/client-core';
import { lessonMoveRoutes, type RescheduleRequest } from '@ab/schedule';
import { useSelector } from '@tanstack/react-form';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useId } from 'react';
import { t, useAppForm, useClock, useViewerTz } from '@ab/web-kit';
import { isMakeup } from '@/features/teaching/booking';
import { useSharedCourse } from '@/features/teaching/course-shared';
import {
  conflictsOf,
  LESSON_FORM_TEXT,
  LESSONS_KEY,
  rescheduleLesson,
} from '@/features/teaching/schedule/api';
import { familyTz } from '@/features/teaching/schedule/reschedule/reschedule';
import { courseChangeOf, emptyMove, moveBody, moveDays, moveIssues } from './move-draft';
import type { MoveDraft, RescheduleFormProps } from './RescheduleForm.types';

/** A clash stays in the mutation for the conflict notice, so the form line shows no copy of it. */
function keepConflict(e: unknown): void {
  if (conflictsOf(e) === null) throw e;
}

function useMove({ lesson, onDone }: RescheduleFormProps) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: RescheduleRequest) => rescheduleLesson({ id: lesson.id, body }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: LESSONS_KEY });
      onDone(t.lessons.rescheduled);
    },
  });
}

/** «This and later» on a course lesson opens its change of days; back returns to one lesson. */
function courseChangeProps(
  props: RescheduleFormProps,
  scope: MoveDraft['scope'],
  toOne: () => void,
) {
  const subscriptionId = courseChangeOf(props.lesson, scope);
  return subscriptionId === null ? null : { subscriptionId, onBack: toOne, onDone: props.onDone };
}

/** Picks a start on the teacher's slot grid (R-SCH-07, journey 4); a 409 clash allows override. */
export function useRescheduleForm(props: RescheduleFormProps) {
  const { lesson, near } = props;
  const move = useMove(props);
  const shared = useSharedCourse();
  const form = useAppForm(
    mappedRouteForm({
      route: lessonMoveRoutes.reschedule,
      defaultValues: emptyMove(),
      send: (body) => move.mutateAsync(body).catch(keepConflict),
      check: moveIssues(lesson),
      toBody: (draft) => moveBody(lesson, draft),
    }),
  );
  const draft = useSelector(form.store, (s) => s.values);
  const pick = (startsAt: string) => {
    move.reset();
    form.setFieldValue('startsAt', startsAt);
    form.setFieldValue('byday', null);
  };
  const override = (reason: string) => {
    form.setFieldValue('override', reason);
    // A change check would clear the refusal the send just put on the form line.
    const clear = () => form.setFieldValue('override', '', { dontValidate: true });
    void form.handleSubmit().finally(clear);
  };
  const tz = familyTz(lesson);
  const time = {
    lesson,
    near: near ?? lesson.starts_at,
    startsAt: draft.startsAt,
    scope: draft.scope,
    tz,
    clock: { ...useClock(), tz: useViewerTz() },
    days: moveDays(lesson, draft),
    onPick: pick,
    onDays: (days: number[]) => form.setFieldValue('byday', days),
  };
  return {
    form,
    formId: useId(),
    draft,
    time,
    ruleAllowed: lesson.rule_id !== null && !isMakeup(lesson),
    conflicts: conflictsOf(move.error),
    busy: move.isPending,
    messages: { ...LESSON_FORM_TEXT, ...shared.messagesOf(move.error) },
    override,
    changeSlot: () => pick(''),
    courseChange: courseChangeProps(props, draft.scope, () => form.setFieldValue('scope', 'one')),
  };
}
