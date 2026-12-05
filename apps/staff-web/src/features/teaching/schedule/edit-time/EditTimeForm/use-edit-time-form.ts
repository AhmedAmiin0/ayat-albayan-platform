import { mappedRouteForm, useServerNow } from '@ab/client-core';
import { lessonMoveRoutes, timeEditModeSchema } from '@ab/schedule';
import { zonedPartsIn } from '@ab/time';
import { useSelector } from '@tanstack/react-form';
import { useId } from 'react';
import { z } from 'zod';
import { t, useAppForm } from '@ab/web-kit';
import { conflictsOf, LESSON_FORM_TEXT } from '@/features/teaching/schedule/api';
import {
  changeOf,
  moveDays,
  startsAtOf,
  timesFor,
  validLength,
  willNotify,
} from '@/features/teaching/schedule/edit-time/edit-time';
import { timeEditMode } from '@/features/teaching/schedule/edit-time/edit-time.contract';
import type { FieldState } from '@/features/teaching/schedule/edit-time/EditTimeFields';
import { durationMin } from '@/features/teaching/schedule/lesson/lessons';
import { draftBody, editIssues, startDraft } from './edit-draft';
import { isStale, keepApart, useSave } from './use-edit-save';
import type { EditDraft, EditSave, EditTarget, EditTimeFormProps } from './EditTimeForm.types';

const REASON = {
  label: t.lessons.timeEdit.reason,
  hint: t.lessons.timeEdit.reasonHint,
  maxLength: 300,
};

const TITLE = z.record(timeEditModeSchema, z.string()).readonly().decode({
  move: t.lessons.timeEdit.title,
  correct: t.lessons.timeEdit.correctTitle,
});

function useChoice({ lesson, mode }: EditTarget, draft: EditDraft) {
  const tz = lesson.teacher.tz;
  const now = useServerNow();
  const was = { startsAt: lesson.starts_at, durationMin: durationMin(lesson) };
  const choice = { date: draft.date, time: draft.time, durationMin: draft.durationMin, tz };
  const change = changeOf(was, choice);
  const zones = [...new Set([tz, ...lesson.students.map((s) => s.tz)])];
  const startDay = (z: string) => zonedPartsIn(new Date(lesson.starts_at), z).date;
  const sameDay = zones.map((z) => ({ tz: z, date: startDay(z) }));
  const changed = change.start || change.duration;
  const next = { startsAt: startsAtOf(choice), durationMin: draft.durationMin };
  const canNotify = willNotify(mode, change, { ...choice, now });
  const valid = validLength(draft.durationMin);
  return {
    was,
    choice,
    change,
    open: changed && valid,
    times: timesFor(mode, choice, { now, sameDay }),
    days: moveDays(now, tz),
    summary: { lesson, mode, next, change, canNotify, notify: draft.notify, changed, valid },
  };
}

function useDraftForm(target: EditTarget, save: EditSave) {
  const form = useAppForm(
    mappedRouteForm({
      route: lessonMoveRoutes.editTime,
      defaultValues: startDraft(target.lesson),
      send: (body) => save.mutateAsync(body).then(() => undefined, keepApart),
      check: editIssues(target.mode),
      toBody: (draft) => draftBody(target, draft),
    }),
  );
  const override = (reason: string) => {
    form.setFieldValue('override', reason);
    // A change check would clear the refusal the send just put on the form line.
    const clear = () => form.setFieldValue('override', '', { dontValidate: true });
    void form.handleSubmit().finally(clear);
  };
  const draft = useSelector(form.store, (s) => s.values);
  const choice = useChoice(target, draft);
  const stale = isStale(save.error);
  const clearSave = () => {
    if (!stale) save.reset();
  };
  const patch = (p: Partial<FieldState>) => {
    clearSave();
    const next = { ...choice.choice, ...p };
    form.setFieldValue('date', next.date);
    form.setFieldValue('time', next.time);
    form.setFieldValue('durationMin', next.durationMin);
  };
  return { form, override, draft, choice, stale, clearSave, patch };
}

/** Edits this lesson in place (R-SCH-11); a closed payout month refuses length changes. */
export function useEditTimeForm(props: EditTimeFormProps) {
  const target: EditTarget = { lesson: props.lesson, mode: timeEditMode(props.lesson) ?? 'move' };
  const { save, lock, ...sent } = useSave(props);
  const { form, override, draft, choice, stale, clearSave, patch } = useDraftForm(target, save);
  const heldLock = choice.change.duration ? lock : null;
  const { mode } = target;
  return {
    form,
    formId: useId(),
    draft,
    mode,
    done: sent.done,
    lock: heldLock,
    blocked: !choice.open || stale || heldLock !== null,
    title: TITLE[mode],
    messages: LESSON_FORM_TEXT,
    fields: {
      mode,
      tz: choice.choice.tz,
      value: choice.choice,
      times: choice.times,
      days: choice.days,
    },
    reason: { ...REASON, required: mode === 'correct', messages: LESSON_FORM_TEXT },
    summary: choice.summary,
    actions: {
      conflicts: conflictsOf(save.error),
      teacherTz: choice.choice.tz,
      busy: save.isPending,
      studentNames: Object.fromEntries(props.lesson.students.map((s) => [s.id, s.name])),
      onChangeSlot: () => save.reset(),
      onOverride: override,
      lock: heldLock,
      stale,
      wasLength: choice.was.durationMin,
      onRestore: () => patch({ durationMin: choice.was.durationMin }),
    },
    patch,
    clearSave,
    setNotify: (notify: boolean) => form.setFieldValue('notify', notify),
  };
}
