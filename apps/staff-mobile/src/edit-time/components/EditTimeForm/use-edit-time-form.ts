import { useServerNow } from '@ab/client-core';
import type { LessonView, TimeEditMode } from '@ab/schedule';
import { useState } from 'react';
import { useClockCycle, useViewerTz } from '@/core/lib/clock';
import { familyTz } from '@/teaching';
import { canSubmit, editBody, lengthOf, type EditState } from '@/edit-time/lib/edit-time-body';
import { editTimeFailure } from '@/edit-time/lib/edit-time-errors';
import { lengthLocked, payoutLockOf, type PayoutLock } from '@/edit-time/lib/edit-time-lock';
import { useEditTime } from '@/edit-time/lib/queries';
import { editMode } from '@/edit-time/lib/types';

/** A move's picked start was offered for the other length, so restoring the length asks again. */
const restoreOf = (lesson: LessonView, mode: TimeEditMode | null): Partial<EditState> => ({
  durationMin: lengthOf(lesson),
  ...(mode === 'move' ? { picked: null } : {}),
});

export function useEditTimeForm(lesson: LessonView) {
  const cycle = useClockCycle();
  const viewerZone = useViewerTz();
  const mode = editMode(lesson);
  const edit = useEditTime(lesson.id);
  const now = useServerNow();
  const [state, setState] = useState<EditState>({
    picked: null,
    durationMin: lengthOf(lesson),
    reason: '',
    notify: true,
  });
  // payout_locked outlives edit.reset(): it holds the length back whatever the form does next.
  const [lock, setLock] = useState<PayoutLock | null>(null);
  const failure = edit.isError ? editTimeFailure(edit.error, cycle, viewerZone) : null;
  const frozen = lengthLocked(lock, lesson, state);
  const change = (patch: Partial<EditState>) => {
    edit.reset();
    setState((s) => ({ ...s, ...patch }));
  };
  const body = editBody(lesson, state, now);
  const save = () =>
    body && edit.mutate(body, { onError: (e) => setLock((l) => payoutLockOf(e) ?? l) });
  return {
    edit,
    mode,
    tz: familyTz(lesson),
    failure,
    editor: {
      lesson,
      state,
      now,
      lock,
      frozen,
      pending: edit.isPending,
      canSave: canSubmit(lesson, state, now) && !frozen,
      change,
      setNotify: (notify: boolean) => setState((s) => ({ ...s, notify })),
      restore: () => change(restoreOf(lesson, mode)),
      save,
    },
  };
}
