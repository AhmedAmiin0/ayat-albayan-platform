import type { GroupTeacher, SeatAsk, SeatChild, SeatGroup } from '../seats';
import type { TurnKind } from './waiting.schemas';

export interface WaitingChild extends Pick<SeatChild, 'gender' | 'age'> {
  id: string;
  askedAt: Date;
  /** Another lesson of the child stands at the hour of one to come (findConflicts). */
  isStudentBusy: boolean;
}

export interface Turn {
  id: string;
  kind: TurnKind;
}

export interface TurnsInput {
  /** The children who wait now: none with an open offer or question. */
  waiting: readonly WaitingChild[];
  /**
   * The places that are free now (freePlaces), each with the ids of the children who had it
   * already: they keep their place in the list for the one after it.
   */
  places: readonly ReadonlySet<string>[];
  group: SeatGroup;
  teacher: GroupTeacher;
  nextLessonNo: number | null;
  /** The academy's rule for girls; no value of its own setting is on. */
  isRuleOn: boolean;
  mixedUntilAge: number;
}

/** A lesson of a group of the same course. */
export interface VisitLesson {
  id: string;
  groupId: string;
  startsAt: Date;
  /** `places`: of this lesson, the visits already agreed counted in `kept`. */
  group: SeatGroup;
  teacher: GroupTeacher;
  isStudentBusy: boolean;
}

export interface VisitInput {
  child: Pick<SeatChild, 'gender' | 'age'>;
  ownGroupId: string;
  /** Visits this seat has had, and the most it may have. */
  used: number;
  most: number;
  lessons: readonly VisitLesson[];
  now: Date;
  isRuleOn: boolean;
  mixedUntilAge: number;
}

/** A seat or a visit nobody has asked for yet, before the rule for girls is asked. */
export interface FitAsk extends Pick<
  SeatAsk,
  'group' | 'nextLessonNo' | 'isNewcomer' | 'isStudentBusy' | 'mixedUntilAge'
> {
  child: Pick<SeatChild, 'gender' | 'age'>;
  teacher: GroupTeacher;
}
