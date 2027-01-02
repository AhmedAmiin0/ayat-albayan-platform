import { mayAddStudent, mayRemoveStudent, type PlaceAction } from '@ab/schedule';
import { onRuleOnly, usePlacedStudents, usePlaceSaving } from '@ab/client-core';
import { call, pathKey, useNow, usePermissions } from '@ab/mobile-kit';
import { useState } from 'react';
import type { StudentPlaceActionsProps } from './StudentPlaceActions.types';

/** Who may book, while the lesson is open and ahead. */
export function useStudentPlaceActions({ lesson }: StudentPlaceActionsProps) {
  const now = useNow();
  const canBook = usePermissions()('booking.write');
  const [action, setAction] = useState<PlaceAction | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const isSaving = usePlaceSaving(lesson.id);
  const canAdd = canBook && mayAddStudent(lesson, now);
  // One student on the lesson: another may still stand on its weekly rule alone.
  const isAsked = canAdd && lesson.rule_id !== null && lesson.students.length === 1;
  const placed = usePlacedStudents({ call, lesson, lessonsKey: pathKey('/lessons') }, isAsked);
  return {
    canAdd,
    canRemove: canBook && mayRemoveStudent(lesson, now, onRuleOnly(placed)),
    action,
    notice,
    open: (next: PlaceAction) => {
      setNotice(null);
      setAction(next);
    },
    // While it saves the sheet stays: the answer closes it, or is said in it.
    close: () => (isSaving ? undefined : setAction(null)),
    done: (message: string) => {
      setNotice(message);
      setAction(null);
    },
  };
}
