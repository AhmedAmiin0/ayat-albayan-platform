import { onRuleOnly, usePlacedStudents } from '@ab/client-core';
import { mayAddStudent, mayRemoveStudent } from '@ab/schedule';
import { call, useNow, usePermissions } from '@ab/web-kit';
import { LESSONS_KEY } from '@/features/teaching/schedule/api';
import type { StudentPlaceButtonsProps } from './StudentPlaceButtons.types';

/** Who may book, while the lesson is open and ahead. */
export function useStudentPlaceButtons({ lesson }: StudentPlaceButtonsProps) {
  const now = useNow();
  const canBook = usePermissions().can('booking.write');
  const canAdd = canBook && mayAddStudent(lesson, now);
  // One student on the lesson: another may still stand on its weekly rule alone.
  const isAsked = canAdd && lesson.rule_id !== null && lesson.students.length === 1;
  const placed = usePlacedStudents({ call, lesson, lessonsKey: LESSONS_KEY }, isAsked);
  return { canAdd, canRemove: canBook && mayRemoveStudent(lesson, now, onRuleOnly(placed)) };
}
