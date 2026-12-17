import {
  moveFloorDate,
  moveStartsAt,
  moveValueOf,
  quarterHours,
  teacherLessonProblem,
  teacherLessonWrites,
  useServerNow,
  type MoveValue,
} from '@ab/client-core';
import { dateClockText } from '@ab/time';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { call, t, tzCity, useClock } from '@ab/web-kit';
import type { MoveDialogProps, MoveDialogView } from './MoveDialog.types';

const w = t.teacherLessonPanel;
const FIELDS = { weekday: 'long', day: 'numeric', month: 'long' } as const;

/** Her own move (docs/72 Part 7 item 1): a day and a 15-minute time on her clock, sent as UTC. */
export function useMoveDialog(p: MoveDialogProps): MoveDialogView {
  const client = useQueryClient();
  const clock = useClock();
  const now = useServerNow();
  const [value, setValue] = useState<MoveValue>(() => moveValueOf(p.startsAt, p.tz));
  const [reason, setReason] = useState('');
  const invalidate = (queryKey: readonly unknown[]) => client.invalidateQueries({ queryKey });
  const move = useMutation(teacherLessonWrites({ call, invalidate }).reschedule);
  const startsAt = moveStartsAt(value, p.tz);
  const submit = () => {
    if (startsAt === null) return;
    const input = { id: p.lessonId, startsAt, reason: reason.trim() };
    move.mutate(input, { onSuccess: () => p.onDone(w.moved) });
  };
  const when = dateClockText(new Date(p.startsAt), { tz: p.tz, ...clock }, FIELDS);
  return {
    words: t.teacherLessonPanel,
    value,
    set: (patch) => setValue({ ...value, ...patch }),
    reason,
    setReason,
    times: quarterHours(value.time),
    floor: moveFloorDate(now, p.tz),
    current: w.current.replace('{time}', when),
    hint: w.rescheduleHint.replace('{tz}', tzCity(p.tz) ?? p.tz),
    pending: move.isPending,
    canSave: startsAt !== null && !move.isPending,
    error: move.isError ? w.errors[teacherLessonProblem(move.error)] : null,
    submit,
  };
}
