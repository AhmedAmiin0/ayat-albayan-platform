import type { SeatGroup } from '../seats';
import type { VisitInput, VisitLesson } from '../waiting';
import { aSeatAsk, somePlaces } from './seat-ask.builder';
import { weekOf } from './series.builder';

type VisitLessonOver = Partial<Omit<VisitLesson, 'group'>> & { group?: Partial<SeatGroup> };

/** A lesson to come of another girls' group (7 to 9) with a woman and free places. */
export function aVisitLesson(id: string, over: VisitLessonOver = {}): VisitLesson {
  const { group, ...rest } = over;
  return {
    id,
    groupId: 'other-group',
    startsAt: weekOf(3),
    suitsTeacher: true,
    isTeacherApproved: true,
    isStudentBusy: false,
    ...rest,
    group: { ...aSeatAsk().build().group, ...group },
  };
}

export const aFullVisitLesson = (id: string): VisitLesson =>
  aVisitLesson(id, { group: { places: somePlaces({ most: 3, open: 3 }) } });

/** A girl of 8 who has not used her one visit; the rule for girls is on. */
export const aVisitInput = (over: Partial<VisitInput>): VisitInput => ({
  child: { gender: 'female', age: 8 },
  ownGroupId: 'own-group',
  used: 0,
  most: 1,
  lessons: [],
  now: weekOf(2),
  isRuleOn: true,
  mixedUntilAge: 0,
  ...over,
});
