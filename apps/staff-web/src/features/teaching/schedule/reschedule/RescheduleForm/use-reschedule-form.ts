import { mappedRouteForm } from '@ab/client-core';
import { lessonMoveRoutes, type LessonView, type RescheduleRequest } from '@ab/schedule';
import { useSelector } from '@tanstack/react-form';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useId } from 'react';
import { t, useAppForm, useClock, useViewerTz } from '@ab/web-kit';
import { isMakeup } from '@/features/teaching/booking';
import { useSharedCourse } from '@/lib/course-shared';
import {
  conflictsOf,
  LESSON_FORM_TEXT,
  LESSONS_KEY,
  rescheduleLesson,
} from '@/features/teaching/schedule/api';
import { familyTz, moveTeacher } from '@/features/teaching/schedule/reschedule/reschedule';
import { courseChangeOf, emptyMove, moveBody, moveDays, moveIssues } from './move-draft';
import type { MoveDraft, RescheduleFormProps } from './RescheduleForm.types';

type Scope = MoveDraft['scope'];

/** A clash stays in the mutation for the conflict notice, so the form line shows no copy of it. */
function keepConflict(e: unknown): void {
  if (conflictsOf(e) === null) throw e;
}

function useMove({ lesson, fromLeave, onDone }: RescheduleFormProps) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: RescheduleRequest) => rescheduleLesson({ id: lesson.id, body }),
    onSuccess: async ({ told = true }) => {
      await queryClient.invalidateQueries({ queryKey: LESSONS_KEY });
      if (told) onDone(t.lessons.rescheduled);
      else fromLeave?.onUntold();
    },
    onError: (error) => fromLeave?.onRefused(error),
  });
}

/** «This and later» on a course lesson opens its change of days; back returns to one lesson. */
function courseChangeProps(props: RescheduleFormProps, scope: Scope, toOne: () => void) {
  const subscriptionId = courseChangeOf(props.lesson, scope);
  return subscriptionId === null ? null : { subscriptionId, onBack: toOne, onDone: props.onDone };
}

interface ScopeSetters {
  set: (scope: Scope) => void;
  pick: (startsAt: string) => void;
}

/** Whose hours the grid shows; one teacher's hours say nothing about a slot of another. */
function byScope(lesson: LessonView, scope: Scope, { set, pick }: ScopeSetters) {
  const teacher = moveTeacher(lesson, scope);
  const onScope = (next: Scope) => {
    set(next);
    if (moveTeacher(lesson, next).id !== teacher.id) pick('');
  };
  return { teacher, onScope };
}

/** A leave is about single lessons: the course stays as it is, so nothing is asked. */
function scopesOf({ lesson, fromLeave }: RescheduleFormProps, onChange: ScopeSetters['set']) {
  const ruleAllowed = lesson.rule_id !== null && !isMakeup(lesson);
  return fromLeave ? null : { onChange, ruleAllowed, label: t.lessons.scopeLabelMove };
}

/** What the slot grid shows of the move as it is picked now. */
function useShownTime({ lesson, near = lesson.starts_at }: RescheduleFormProps, draft: MoveDraft) {
  return {
    ...{ lesson, near, startsAt: draft.startsAt, scope: draft.scope },
    tz: familyTz(lesson),
    clock: { ...useClock(), tz: useViewerTz() },
    days: moveDays(lesson, draft),
  };
}

/** Picks a start on the teacher's slot grid (R-SCH-07, journey 4); a 409 clash allows override. */
export function useRescheduleForm(props: RescheduleFormProps) {
  const { lesson, fromLeave } = props;
  const move = useMove(props);
  const shared = useSharedCourse();
  const form = useAppForm(
    mappedRouteForm({
      route: lessonMoveRoutes.reschedule,
      defaultValues: emptyMove(),
      send: (body) => move.mutateAsync(body).catch(keepConflict),
      check: moveIssues(lesson),
      toBody: (draft) => moveBody(lesson, draft, fromLeave?.timeOffId),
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
  const scoped = byScope(lesson, draft.scope, { pick, set: (s) => form.setFieldValue('scope', s) });
  const time = {
    ...useShownTime(props, draft),
    onPick: pick,
    onDays: (days: number[]) => form.setFieldValue('byday', days),
  };
  return {
    form,
    formId: useId(),
    draft,
    time,
    ...scoped,
    scopes: scopesOf(props, scoped.onScope),
    conflicts: conflictsOf(move.error),
    busy: move.isPending,
    messages: { ...LESSON_FORM_TEXT, ...shared.messagesOf(move.error) },
    override,
    changeSlot: () => pick(''),
    courseChange: courseChangeProps(props, draft.scope, () => scoped.onScope('one')),
  };
}
