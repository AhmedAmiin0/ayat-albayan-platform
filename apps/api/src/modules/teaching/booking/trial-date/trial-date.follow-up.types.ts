import type { TrialDateResult, BookingRequest } from '@ab/shared';
import type { MovedTrial } from './trial-date.plan';

export interface Moved {
  old: MovedTrial;
  result: TrialDateResult;
  actorId: string;
  /** FamilyMoveNotice's choice: the family hears the move by lesson_rescheduled. */
  familyNotice: boolean;
}

export interface FollowUp extends Omit<Moved, 'old'> {
  req: BookingRequest;
  old: MovedTrial | null;
}
