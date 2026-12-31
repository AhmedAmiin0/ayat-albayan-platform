import type { PortalMeetingRef } from '../../people/students/family';

export interface MeetingInviteLink extends PortalMeetingRef {
  token: string;
}

export interface MeetingLink {
  token: string;
  /** The invited student's meeting, as the family app opens it. */
  ref: PortalMeetingRef | null;
}
