import {
  moveFloorDate,
  moveStartsAt,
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
  const [value, setValue] = useState<MoveValue>(() => moveValueOf(p.startsAt, p.tz));
  const [reason, setReason] = useState('');
  const invalidate = (queryKey: readonly unknown[]) => client.invalidateQueries({ queryKey });
  const move = useMutation(teacherLessonWrites({ call, invalidate }).reschedule);
  const startsAt = moveStartsAt(value, p.tz);
  const submit = () => {
    if (startsAt === null || move.isPending) return;
    const input = { id: p.lessonId, startsAt, reason: reason.trim() };
    move.mutate(input, { onSuccess: () => p.onDone(w.moved) });
  };
  return {
    ...{ value, reason, setReason, submit },
    set: (patch) => setValue({ ...value, ...patch }),
    floor: moveFloorDate(now, p.tz),
    hint: w.rescheduleHint.replace('{tz}', p.tz),
    pending: move.isPending,
    canSave: startsAt !== null && !move.isPending,
    error: move.isError ? w.errors[teacherLessonProblem(move.error)] : null,
  };
}
