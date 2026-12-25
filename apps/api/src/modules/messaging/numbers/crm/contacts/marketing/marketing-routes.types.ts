import type { CrmMarketingSet } from '@ab/shared';
import type { AuthUser } from '@/common/auth/verify-token';

/** A staff write on one contact's marketing stop. */
export interface CrmMarketingWrite {
  user: AuthUser;
  id: string;
  body: CrmMarketingSet;
}

/** The guardian of a login and its own phones (never a student's own number). */
export interface GuardianPhones {
  id: string;
  phones: string[];
}
