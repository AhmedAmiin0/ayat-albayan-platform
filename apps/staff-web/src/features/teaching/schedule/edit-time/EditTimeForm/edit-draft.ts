import type { ApiIssue } from '@ab/core';
import type { LessonTimeEdit, LessonView, TimeEditMode } from '@ab/schedule';
import { zonedPartsIn } from '@ab/time';
import { editBody, validLength } from '@/features/teaching/schedule/edit-time/edit-time';
import { durationMin } from '@/features/teaching/schedule/lesson/lessons';
import type { EditDraft, EditTarget } from './EditTimeForm.types';

export function startDraft(lesson: LessonView): EditDraft {
  const { date, time } = zonedPartsIn(new Date(lesson.starts_at), lesson.teacher.tz);
  return { date, time, durationMin: durationMin(lesson), reason: '', notify: true, override: '' };
}

const reasonMissing = (mode: TimeEditMode, draft: EditDraft) =>
  mode === 'correct' && draft.reason.trim() === '';

/** A correction records why the lesson's time was wrong; the body schema leaves reason optional. */
export const editIssues =
  (mode: TimeEditMode) =>
  (draft: EditDraft): ApiIssue[] =>
    reasonMissing(mode, draft)
      ? [{ path: 'reason', message: 'reason_required', code: 'custom' }]
      : [];

/** PATCH /lessons/:id/time; null for a length the API does not take (a migrated 40). */
export function draftBody({ lesson, mode }: EditTarget, draft: EditDraft): LessonTimeEdit | null {
  const { reason, notify } = draft;
  const choice = { ...draft, tz: lesson.teacher.tz };
  const override = draft.override || undefined;
  const expected = { expectedStartsAt: lesson.starts_at, expectedEndsAt: lesson.ends_at };
  return validLength(draft.durationMin)
    ? editBody({ mode, ...expected, choice, reason, notify, override })
    : null;
}
