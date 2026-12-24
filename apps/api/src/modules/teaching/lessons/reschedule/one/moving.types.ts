import type { RescheduleRequest } from '@ab/schedule';
import type { AuthUser } from '@/common/auth/verify-token';

export type MoveOne = Extract<RescheduleRequest, { scope: 'one' }>;

/** What a move of one lesson knows besides the lesson itself. */
export interface Moving {
  body: MoveOne;
  actor: AuthUser;
  /** StandInRule said so: another teacher takes this one lesson. */
  standIn?: boolean;
}

export interface RescheduleOneInput extends Moving {
  lessonId: string;
}
