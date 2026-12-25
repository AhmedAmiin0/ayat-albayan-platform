import type { PortalMeetingRef } from '@ab/shared';
import type { AuthUser } from '@/common/auth/verify-token';
import type { EngineAware } from '@/modules/teaching/classroom';

export interface PortalMeetingCall extends PortalMeetingRef, EngineAware {
  user: AuthUser;
}
