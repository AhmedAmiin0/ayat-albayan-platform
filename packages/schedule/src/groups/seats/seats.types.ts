import type { Gender } from '@ab/catalog';
import type { GroupGender } from './seats.schemas';

/** The places of one group, or of one of its lessons when a visit is looked for. */
export interface GroupPlaces {
  /** The group runs from this many open seats on. */
  least: number;
  most: number;
  open: number;
  /** Waiting for a payment; its time being over frees nothing, only the job that closes it does. */
  held: number;
  /**
   * Offered to a child of the waiting list, or asked of the office, until a named hour; and the
   * most visits agreed for one of the lessons to come, so that no lesson gets too many children.
   */
  kept: number;
}

export interface GroupTeacher {
  gender: Gender;
  /** False while the teacher is paused or still waits for the academy's yes. */
  isApproved: boolean;
}

export interface SeatGroup {
  gender: GroupGender;
  ageFrom: number | null;
  ageTo: number | null;
  /** The number of the last lesson a child may begin with. */
  joinUntil: number;
  places: GroupPlaces;
}

export interface SeatChild {
  gender: Gender | null;
  age: number | null;
  /** Holds or sits on a seat of this group already. */
  isSeated: boolean;
  /** One of the kept places is offered to this child. */
  hasOffer: boolean;
}

export interface SeatAsk {
  group: SeatGroup;
  child: SeatChild;
  /** The first lesson that has not begun; null when none is left (nextLessonNo). */
  nextLessonNo: number | null;
  /**
   * False for a child who comes from another group, or whose seat is only put right: late joining
   * is not asked then, only whether a lesson is left.
   */
  isNewcomer: boolean;
  /** The rule for girls allows this teacher and this child (the academy's setting counted in). */
  mayPair: boolean;
  /** False while the teacher is paused or still waits for the academy's yes. */
  isTeacherApproved: boolean;
  /** Another lesson of the child stands at the hour of one to come (findConflicts). */
  isStudentBusy: boolean;
  /** Boys and girls may sit together up to this age; 0 = never. */
  mixedUntilAge: number;
}
