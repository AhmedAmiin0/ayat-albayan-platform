import { bothAnswers } from './join-teacher-lists';
import type { ListedCard, StepTeacherList, StepTeachers } from './teacher-list.types';
import { isLeftOut, isListEmpty } from './teachers-for-all';
import { useTeacherList } from './use-teacher-list';

/** The teacher step of a booking, web and phone: the cards, what stands above them, or why none. */
export function useStepTeachers<T extends ListedCard>(step: StepTeachers<T>): StepTeacherList<T> {
  const { teachers, forAnybody, asked, words, none } = step;
  const answer = bothAnswers(teachers, forAnybody);
  const { nobody, ...head } = useTeacherList({
    data: answer.data,
    isLeftOut: isLeftOut(forAnybody.data),
    asked,
    words,
  });
  const isNobody = isListEmpty(teachers.data, forAnybody.data);
  return { ...answer, ...head, empty: isNobody ? (nobody ?? none) : undefined };
}
