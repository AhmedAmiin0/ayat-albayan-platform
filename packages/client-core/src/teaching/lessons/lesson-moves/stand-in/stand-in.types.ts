import type { RouteBody, RouteResult } from '@ab/core';
import type { lessonActionRoutes, lessonMoveRoutes } from '@ab/schedule';
import type {
  CoverRow,
  CoverTeacher,
  LeaveChoice,
  standInRoutes,
  StandInTeachers,
} from '@ab/shared';
import type { StaleWrite } from '../../../../core/query';

type Moves = typeof lessonMoveRoutes;
type Actions = typeof lessonActionRoutes;

export type RescheduleBody = RouteBody<Moves['reschedule']>;
export type CancelBody = RouteBody<Actions['cancel']>;
export type KeepBody = RouteBody<(typeof standInRoutes)['keep']>;
export type CoverLesson = CoverRow['lesson'];

/** Where a cover list comes from; the page and its picker never know why. */
export interface CoverSource {
  kind: 'leave';
  timeOffId: string;
}

/** Every decision names the leave it was asked in, or a later answer overrules the first. */
interface InLeave {
  lesson: CoverLesson;
  timeOffId: string;
}

export interface LeaveChoiceInputs {
  stand_in: InLeave & { teacherId: string };
  /** The lesson's own teacher unless another is named. */
  move: InLeave & { startsAt: string; teacherId?: string };
  /** The one neutral sentence: the family may read it, so it never says somebody is away. */
  cancel: InLeave & { reason: string };
  keep: InLeave;
}

/** One row's decision, with what its write needs. */
export type LeaveDecision<C extends LeaveChoice = LeaveChoice> = {
  [K in C]: { choice: K; input: LeaveChoiceInputs[K] };
}[C];

type FamilyWords = Readonly<{ family: { body: string } }>;

export interface FamilyNoticeAsk {
  row: CoverRow;
  teacher: Pick<CoverTeacher, 'name' | 'is_regular'>;
  /** hr.standIn, in the language of the reader. */
  words: Readonly<{ notice: FamilyWords; givenBack: FamilyWords }>;
  day: (at: Date, tz: string) => string;
  viewerTz: string;
}

/** hr.standIn.noAccount, in the language of the reader. */
type NoAccountWords = Readonly<
  Record<
    | ('heard' | 'family' | 'keep' | 'phone' | 'unknown')
    | ('stand_in' | 'on_leave' | 'regular' | 'before'),
    string
  >
>;

/** What a picker needs of a lesson, with or without a leave. */
export type StandInRow = Pick<CoverRow, 'lesson' | 'students' | 'teacher_has_login'>;

export interface UnheardAsk {
  row: StandInRow;
  choice: LeaveChoice | null;
  /** Chosen for the lesson; `has_login` is absent while nobody knows it. */
  teacher: Pick<CoverTeacher, 'name' | 'is_regular'> & Partial<Pick<CoverTeacher, 'has_login'>>;
  words: NoAccountWords;
  separator: string;
}

export interface ChangedLineAsk extends Omit<UnheardAsk, 'choice' | 'words'> {
  /** hr.standIn, in the language of the reader. */
  words: Readonly<{ toldGivenBack: string; toldChanged: string; noAccount: NoAccountWords }>;
}

export interface RegularAwayAsk {
  lesson: Pick<CoverLesson, 'regular_teacher'>;
  /** What the list of teachers said; undefined while it is read. */
  answer: Pick<StandInTeachers, 'regular_on_leave'> | undefined;
  /** hr.standIn.change, in the language of the reader. */
  words: Readonly<{ regularAway: string }>;
}

export type ChangeStandIn = StaleWrite<
  { lesson: CoverLesson; teacherId: string },
  RouteResult<Moves['reschedule']>
>;

export type DecisionResult =
  /** `told`: false when its hour had come, so the server told nobody (docs/83 §5.7). */
  | { lessonId: string; saved: true; choice: LeaveChoice; told: boolean }
  | { lessonId: string; saved: false; error: unknown };

export interface SaveDecisionsAsk {
  writes: LeaveLessonMutations;
  decisions: readonly LeaveDecision[];
  /** Called for each row before the next request leaves. */
  onResult?: (result: DecisionResult) => void;
}

export interface LeaveChoiceAnswers {
  stand_in: RouteResult<Moves['reschedule']>;
  move: RouteResult<Moves['reschedule']>;
  cancel: RouteResult<Actions['cancel']>;
  keep: RouteResult<(typeof standInRoutes)['keep']>;
}

/** One write a choice: decisions are saved one by one and each answers for itself. */
export type LeaveLessonMutations = {
  [C in LeaveChoice]: StaleWrite<LeaveChoiceInputs[C], LeaveChoiceAnswers[C]>;
};
