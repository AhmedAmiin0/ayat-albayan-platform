import {
  moveFloorDate,
  moveInput,
  moveValueOf,
  teacherLessonProblem,
  teacherLessonWrites,
  useServerNow,
  type MoveValue,
} from '@ab/client-core';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { call, t } from '@ab/mobile-kit';
import type { MoveFormProps, MoveFormView } from './MoveForm.types';

const w = t.teacherLessonPanel;

/** Her own move (docs/72 Part 7 item 1) on the phone: the native day and time pickers, as UTC. */
export function useMoveForm(p: MoveFormProps): MoveFormView {
  const client = useQueryClient();
  const now = useServerNow();
  const [reason, setReason] = useState('');
  const [value, setValue] = useState<MoveValue>(() => moveValueOf(p.startsAt, p.tz));
  const writes = teacherLessonWrites({
    call,
    invalidate: (queryKey) => client.invalidateQueries({ queryKey }),
  });
  const move = useMutation(writes.reschedule);
  const { lessonId, startsAt: from, tz } = p;
  const input = moveInput({ lessonId, from, value, tz, reason });
  const ready = input !== null && !move.isPending;
  const submit = () => {
    if (ready) move.mutate(input, { onSuccess: () => p.onDone(w.moved) });
  };
  return {
    ...{ value, reason, setReason, submit },
    set: (patch) => setValue({ ...value, ...patch }),
    floor: moveFloorDate(now, p.tz),
    hint: w.rescheduleHint.replace('{tz}', p.tz),
    pending: move.isPending,
    canSave: ready,
    error: move.isError ? w.errors[teacherLessonProblem(move.error)] : null,
  };
}
