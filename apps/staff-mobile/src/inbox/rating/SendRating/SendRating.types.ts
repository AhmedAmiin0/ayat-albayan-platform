import type { ThreadView } from '@ab/shared';

export type RatingThread = Pick<ThreadView, 'phone_e164' | 'guardian_id' | 'display_name'>;

export interface SendRatingProps {
  thread: RatingThread;
}
