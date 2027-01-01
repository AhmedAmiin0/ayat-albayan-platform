import { mayAddStudent, mayRemoveStudent, type PlaceAction } from '@ab/schedule';
import { useNow, usePermissions } from '@ab/mobile-kit';
import { useState } from 'react';
import type { StudentPlaceActionsProps } from './StudentPlaceActions.types';

/** Who may book, while the lesson is open and ahead. */
export function useStudentPlaceActions({ lesson }: StudentPlaceActionsProps) {
  const now = useNow();
  const canBook = usePermissions()('booking.write');
  const [action, setAction] = useState<PlaceAction | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  return {
    canAdd: canBook && mayAddStudent(lesson, now),
    canRemove: canBook && mayRemoveStudent(lesson, now),
    action,
    notice,
    open: (next: PlaceAction) => {
      setNotice(null);
      setAction(next);
    },
    close: () => setAction(null),
    done: (message: string) => {
      setNotice(message);
      setAction(null);
    },
  };
}
