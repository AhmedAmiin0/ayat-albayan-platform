import type { JoinRole } from '@ab/schedule';

export interface AgoraTokenInput {
  room: string;
  uid: number;
  role: JoinRole;
  /** Asked lifetime in seconds; kept between five minutes and the staff default. */
  ttlSeconds?: number;
}
