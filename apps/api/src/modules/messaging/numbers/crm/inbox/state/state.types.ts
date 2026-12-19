import type { CrmInboxAssign, CrmInboxStatusChange } from '@ab/shared';
import type { AuthUser } from '@/common/auth/verify-token';

/** One write on one chat by the signed-in user. */
export interface StateCall<B = undefined> {
  id: string;
  user: AuthUser;
  body: B;
}

export type AssignCall = StateCall<CrmInboxAssign>;
export type StatusCall = StateCall<CrmInboxStatusChange>;

/** One audit row of an inbox write: the value before and after. */
export interface AuditCall {
  user: AuthUser;
  id: string;
  action: 'inbox_assign' | 'inbox_status';
  before: string | null;
  after: string | null;
}
