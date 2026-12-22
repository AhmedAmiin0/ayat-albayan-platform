import { confirmedChipShown, confirmedNow, teacherCanAct } from '@ab/client-core';
import type { LessonView } from '@ab/schedule';
import { useState } from 'react';
import { t, useNow } from '@ab/mobile-kit';
import { useViewerTz } from '@/core/lib/clock';
import { teacherActionError, useTeacherConfirm } from './teacher-lesson-api';

/** The form open in place of her action buttons. */
type OpenForm = 'move' | 'cancel' | null;

export function useTeacherActs(lesson: LessonView, onNotice: (text: string) => void) {
  const now = useNow();
  const tz = useViewerTz();
  const confirm = useTeacherConfirm(lesson.id);
  const [form, setForm] = useState<OpenForm>(null);
  const answer = confirm.data;
  const canAct = teacherCanAct(lesson, now);
  return {
    canConfirm: canAct && !confirmedNow(lesson, answer),
    canCancel: canAct,
    canMove: canAct,
    confirmed: confirmedChipShown(lesson, { answer, now }),
    busy: confirm.isPending,
    error: confirm.isError ? teacherActionError(confirm.error) : undefined,
    confirm: () =>
      confirm.mutate(undefined, { onSuccess: () => onNotice(t.teacherBoard.confirmedOk) }),
    tz,
    form,
    openCancel: () => setForm('cancel'),
    openMove: () => setForm('move'),
    closeForm: () => setForm(null),
    /** A landed move or cancel: the form closes (review 11-11), then the notice. */
    formDone: (text: string) => {
      setForm(null);
      onNotice(text);
    },
  };
}

export type TeacherActs = ReturnType<typeof useTeacherActs>;
