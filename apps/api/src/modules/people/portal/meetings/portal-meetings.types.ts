import type { AuthUser } from '@/common/auth/verify-token';

export interface InvitedStudent {
  studentId: string;
  meetingId: string;
}

export interface PortalMeetingCall extends InvitedStudent {
  user: AuthUser;
}
