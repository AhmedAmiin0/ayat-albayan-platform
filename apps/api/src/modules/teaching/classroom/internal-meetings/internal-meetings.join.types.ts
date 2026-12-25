import type { JoinRole } from '@ab/schedule';
import type { AuthUser } from '@/common/auth/verify-token';
import type { EngineAware } from '@/modules/teaching/classroom/engines/client-engines.types';
import type { MeetingRow } from './internal-meetings.repo';

export interface StaffJoin extends EngineAware {
  user: AuthUser;
  id: string;
}

/** The shared link, or an invitee's own. */
export interface LinkJoin extends EngineAware {
  token: string;
  ip: string;
  body: unknown;
}

/** An invited student from the family app; `key` is the login's limit bucket. */
export interface InviteeJoin extends EngineAware {
  meetingId: string;
  name: string;
  key: string;
}

/** Someone let in, before their seat is taken. */
export interface Entering extends EngineAware {
  meeting: MeetingRow;
  role: JoinRole;
  name: string;
}
