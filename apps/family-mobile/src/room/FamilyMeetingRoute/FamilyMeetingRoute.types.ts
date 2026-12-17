/** A meeting the child was invited to, opened from its chat card. */
export interface MeetingLink {
  studentId: string;
  meetingId: string;
}

/** What the route can show before the room: a bad link, LiveKit loading, no LiveKit. */
export type MeetingNotice = 'missing' | 'loading' | 'sdkFailed';
