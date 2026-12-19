import type { RouteResult } from '@ab/core';
import type { LessonCallState, lessonCallRoutes } from '@ab/schedule';
import type { RouteQueryContext } from '../../../core/query';

type Routes = typeof lessonCallRoutes;

/** The ring button's face (docs/79 §2): `status` is the last ring's outcome line. */
export type RingLabel = 'toStudent' | 'toTeacher' | 'ringing' | 'limit';
export type RingStatus = 'declined' | 'missed' | 'answered';
/** The help line under the button: the rings left today, or the day's limit once it is spent. */
export type RingHintKey = 'left' | 'tomorrow';

export interface RingHint {
  key: RingHintKey;
  /** `rings_left` for «left», `daily_max` for «tomorrow»: the setting, never a fixed «twice». */
  n: number;
}

export interface RingButtonView {
  show: boolean;
  label: RingLabel;
  enabled: boolean;
  status: RingStatus | null;
  hint: RingHint | null;
}

export interface StaffRingInput {
  lessonId: string;
  studentId: string;
}

export interface FamilyRingInput {
  studentId: string;
  lessonId: string;
}

export interface LessonCallCalls {
  staffRing: (input: StaffRingInput) => Promise<RouteResult<Routes['staffRing']>>;
  familyRing: (input: FamilyRingInput) => Promise<RouteResult<Routes['familyRing']>>;
}

export interface LessonCallQuery {
  queryKey: unknown[];
  queryFn: (context?: RouteQueryContext) => Promise<LessonCallState>;
  staleTime: number;
  refetchInterval: (query: { state: { data: LessonCallState | undefined } }) => number | false;
}
