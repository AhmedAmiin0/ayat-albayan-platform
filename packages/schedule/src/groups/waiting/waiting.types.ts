import type { SeatChild, SeatGroup } from '../seats';
import type { TurnKind } from './waiting.schemas';

export interface WaitingChild {
  id: string;
  askedAt: Date;
  /** The strict answer of the rule for girls, whatever the academy's setting says. */
  suitsTeacher: boolean;
}

export interface Turn {
  id: string;
  kind: TurnKind;
}

export interface TurnsInput {
  /** The children who wait now: none with an open offer or question. */
  waiting: readonly WaitingChild[];
  /** The places that are free now (freePlaces). */
  free: number;
  /** Who had this same place already: she keeps her place in the list for the one after it. */
  passedOver: ReadonlySet<string>;
  isRuleOn: boolean;
}

/** A lesson of a group of the same course. */
export interface VisitLesson {
  id: string;
  groupId: string;
  startsAt: Date;
  /** `places`: of this lesson, the visits already agreed counted in `kept`. */
  group: SeatGroup;
  /** The strict answer of the rule for girls, as on WaitingChild. */
  suitsTeacher: boolean;
  isTeacherApproved: boolean;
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
