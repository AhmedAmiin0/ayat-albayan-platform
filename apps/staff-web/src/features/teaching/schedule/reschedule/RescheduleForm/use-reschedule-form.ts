import type { RescheduleScope } from '@ab/schedule';
import { useState } from 'react';
import { useClock, useViewerTz } from '@ab/web-kit';
import { pickedText } from '@/features/teaching/booking';
import { conflictsOf, lessonErrorText } from '@/features/teaching/schedule/api';
import { durationMin } from '@/features/teaching/schedule/lesson/lessons';
import { familyTz } from '@/features/teaching/schedule/reschedule/reschedule';
import { currentDays, dayChoice, seriesAllowed, showsDays } from './reschedule-form';
import type { RescheduleFormProps } from './RescheduleForm.types';
import { useRescheduleMove } from './use-reschedule-move';

/** Picks a start on the teacher's slot grid (R-SCH-07, journey 4); a 409 clash allows override. */
export function useRescheduleForm({ lesson, onDone, onBack, near }: RescheduleFormProps) {
  const clock = { ...useClock(), tz: useViewerTz() };
  const [scope, setScope] = useState<RescheduleScope>('one');
  const [startsAt, setStartsAt] = useState<string | null>(null);
  const [picked, setByday] = useState<number[] | null>(null);
  const [reason, setReason] = useState('');
  const tz = familyTz(lesson);
  const byday = currentDays(lesson, startsAt, picked);
  const move = useRescheduleMove({ lesson, scope, startsAt, byday, reason, onDone });
  const onPick = (slot: { starts_at: string }) => {
    move.reset();
    setStartsAt(slot.starts_at);
    setByday(null);
  };
  return {
    teacherTz: lesson.teacher.tz,
    onBack,
    slot: {
      teacherId: lesson.teacher.id,
      durationMin: durationMin(lesson),
      studentIds: lesson.students.map((st) => st.id),
      studentTz: tz,
      near: near ?? lesson.starts_at,
      value: startsAt,
      onPick,
    },
    scope,
    setScope,
    ruleAllowed: seriesAllowed(lesson),
    startsAt,
    pickedLine: startsAt ? pickedText(startsAt, tz, clock) : null,
    days: showsDays(scope, startsAt) ? dayChoice(startsAt, tz, byday) : null,
    setByday,
    reason,
    setReason,
    conflicts: conflictsOf(move.error),
    error: move.isError ? lessonErrorText(move.error) : null,
    busy: move.isPending,
    canSubmit: startsAt !== null && !move.isPending,
    onChangeSlot: () => {
      move.reset();
      setStartsAt(null);
    },
    onOverride: (why: string) => move.mutate(why),
    onSubmit: () => move.mutate(undefined),
  };
}
