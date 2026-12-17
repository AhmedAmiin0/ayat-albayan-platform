import type { PortalMeetingRef } from '@ab/shared';
import type { AuthUser } from '@/common/auth/verify-token';

export interface PortalMeetingCall extends PortalMeetingRef {
  user: AuthUser;
}
