import type { RouteBody, RouteResult } from '@ab/core';
import type { lessonActionRoutes, lessonMoveRoutes } from '@ab/schedule';
import type { CoverRow, LeaveChoice, standInRoutes } from '@ab/shared';
import type { StaleWrite } from '../../../core/query';

type Moves = typeof lessonMoveRoutes;
type Actions = typeof lessonActionRoutes;

export type RescheduleBody = RouteBody<Moves['reschedule']>;
export type CancelBody = RouteBody<Actions['cancel']>;
export type CoverLesson = CoverRow['lesson'];

/** Where a cover list comes from; the page and its picker never know why. */
export interface CoverSource {
  kind: 'leave';
  timeOffId: string;
}

export interface LeaveChoiceInputs {
  stand_in: { lesson: CoverLesson; teacherId: string };
  /** The lesson's own teacher unless another is named. */
  move: { lesson: CoverLesson; startsAt: string; teacherId?: string };
  /** The family may read the reason, so it never says that somebody is away. */
  cancel: { lesson: CoverLesson; reason: string };
  keep: { lesson: CoverLesson; timeOffId: string };
}

interface LeaveChoiceAnswers {
  stand_in: RouteResult<Moves['reschedule']>;
  move: RouteResult<Moves['reschedule']>;
  cancel: RouteResult<Actions['cancel']>;
  keep: RouteResult<(typeof standInRoutes)['keep']>;
}

/** One write a choice: decisions are saved one by one and each answers for itself. */
export type LeaveLessonMutations = {
  [C in LeaveChoice]: StaleWrite<LeaveChoiceInputs[C], LeaveChoiceAnswers[C]>;
};
