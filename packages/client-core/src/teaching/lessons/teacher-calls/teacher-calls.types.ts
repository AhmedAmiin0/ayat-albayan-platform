import type { RouteBody, RouteParams, RouteQuery, RouteResult } from '@ab/core';
import type { LessonView, teacherLessonRoutes, teacherMeRoutes } from '@ab/schedule';
import type { Call } from '../../../core/http';
import type { RouteQueryContext } from '../../../core/query';

type Routes = typeof teacherLessonRoutes;
type Answer<K extends keyof Routes> = Promise<RouteResult<Routes[K]>>;
type Lesson = RouteParams<Routes['confirm']>;
type Request = RouteParams<Routes['acceptRequest']>;
type Decline = RouteBody<Routes['declineRequest']>;

/** A teacher's reads of her own profile and reads and writes on her own lessons. */
export interface TeacherLessonCalls {
  me: () => Promise<RouteResult<typeof teacherMeRoutes.me>>;
  lessons: (window: RouteQuery<Routes['lessons']>) => Answer<'lessons'>;
  cancel: (lesson: Lesson, body: RouteBody<Routes['cancel']>) => Answer<'cancel'>;
  reschedule: (lesson: Lesson, body: RouteBody<Routes['reschedule']>) => Answer<'reschedule'>;
  /** `body.expectedStartsAt`: the time a push asked about; a lesson moved since is 409. */
  confirm: (lesson: Lesson, body?: RouteBody<Routes['confirm']>) => Answer<'confirm'>;
  acceptRequest: (request: Request) => Answer<'acceptRequest'>;
  declineRequest: (request: Request, body: Decline) => Answer<'declineRequest'>;
}

/** The writes' inputs, as a form or a chat card's buttons hold them. */
export interface TeacherMoveInput {
  id: string;
  startsAt: string;
  /** Empty: no reason is sent. */
  reason?: string;
}
export interface TeacherCancelInput {
  id: string;
  reason: string;
}
export interface RequestAnswerInput {
  requestId: string;
  /** The decline's note to the family; empty: none is sent. */
  note?: string;
}

/** `invalidate`: the app's QueryClient.invalidateQueries, by key. */
export interface TeacherWritePorts {
  call: Call;
  invalidate: (key: readonly unknown[]) => Promise<void>;
}

interface WriteOptions<I> {
  mutationFn: (input: I) => Promise<RouteResult<Routes['cancel']>>;
  onSettled: () => Promise<void>;
}

/** TanStack mutation options of her lesson writes. */
export interface TeacherLessonWrites {
  cancel: WriteOptions<TeacherCancelInput>;
  reschedule: WriteOptions<TeacherMoveInput>;
  acceptRequest: WriteOptions<RequestAnswerInput>;
  declineRequest: WriteOptions<RequestAnswerInput>;
}

/** The queryOptions of her week. */
export interface TeacherLessonsQuery {
  queryKey: unknown[];
  queryFn: (context?: RouteQueryContext) => Promise<LessonView[]>;
}
