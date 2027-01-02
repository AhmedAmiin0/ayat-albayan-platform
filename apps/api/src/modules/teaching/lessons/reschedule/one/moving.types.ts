import type { RescheduleRequest } from '@ab/schedule';
import type { AuthUser } from '@/common/auth/verify-token';
import type { Waiting } from '@/modules/teaching/lessons/store/leave-decision';

export type MoveOne = Extract<RescheduleRequest, { scope: 'one' }>;

/** The hour the sender saw; an older app names none. */
export type SeenTime = Pick<MoveOne, 'expectedStartsAt'>;

/** What a move of one lesson knows besides the lesson itself. */
export interface Moving {
  body: MoveOne;
  actor: AuthUser;
  /** StandInRule said so: another teacher takes this one lesson. */
  standIn?: boolean;
  /** From the page of a leave. */
  waiting?: Waiting;
}

/** Who holds the new lesson: the link it opens, and a name when that is another teacher. */
export interface Holder {
  meeting_link: string | null;
  display_name_ar?: string;
}

export interface RescheduleOneInput extends Moving {
  lessonId: string;
}
