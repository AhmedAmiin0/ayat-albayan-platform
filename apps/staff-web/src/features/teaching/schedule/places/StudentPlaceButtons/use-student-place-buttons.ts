import { mayAddStudent, mayRemoveStudent } from '@ab/schedule';
import { useNow, usePermissions } from '@ab/web-kit';
import type { StudentPlaceButtonsProps } from './StudentPlaceButtons.types';

/** Who may book, while the lesson is open and ahead. */
export function useStudentPlaceButtons({ lesson }: StudentPlaceButtonsProps) {
  const now = useNow();
  const canBook = usePermissions().can('booking.write');
  return {
    canAdd: canBook && mayAddStudent(lesson, now),
    canRemove: canBook && mayRemoveStudent(lesson, now),
  };
}
