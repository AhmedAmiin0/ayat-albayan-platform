import type { Tables } from '@ab/db';
import type { JoinWindowConfig } from '@ab/schedule';
import type { PortalMeetingRef } from '@ab/shared';
import type { AuthUser } from '@/common/auth/verify-token';

export interface PortalMeetingCall extends PortalMeetingRef {
  user: AuthUser;
}

export type PortalRunningCall = Omit<PortalMeetingCall, 'meetingId'>;

/** A meeting's own columns: what its window and its card need. */
export type OpenMeetingRow = Pick<
  Tables<'meetings'>,
  | 'id'
  | 'title'
  | 'created_at'
  | 'starts_at'
  | 'planned_end_at'
  | 'ends_at'
  | 'cancelled_at'
  | 'revoked'
>;

/** Instants that bound the read: a meeting outside them cannot be open or open today. */
export interface OpenMeetingsOf {
  studentId: string;
  instantSince: string;
  endsAfter: string;
  startsBefore: string;
}

export interface RunningRules {
  now: Date;
  /** The student's zone: «today» is their day. */
  tz: string;
  win: JoinWindowConfig;
  /** How long an instant meeting stays open. */
  maxMinutes: number;
}
