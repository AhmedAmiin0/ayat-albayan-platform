import type { MeetingTimes } from '@ab/schedule';
import type { FamilyStudent } from '@/common/push/family-readers';

/** A meeting with the students invited to it now and their family logins. */
export interface LiveMeeting extends MeetingTimes {
  id: string;
  created_at: string;
  students: FamilyStudent[];
}

/** One invitation, by its meeting. */
export interface InvitationRef {
  meetingId: string;
  inviteeId: string;
}

/** Someone who entered a meeting's room, by LiveKit's identity for them. */
export interface MeetingEntry {
  meetingId: string;
  identity: string;
}
