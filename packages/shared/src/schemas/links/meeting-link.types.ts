/** The student invited to a meeting, as the family app opens it. */
interface MeetingRef {
  meetingId: string;
  studentId: string;
}

export interface MeetingInviteLink extends MeetingRef {
  token: string;
}

export interface MeetingLink {
  token: string;
  ref: MeetingRef | null;
}
