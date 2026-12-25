import type { AuthUser } from '@/common/auth/verify-token';

/** A staff write on one contact's marketing stop. */
export interface CrmMarketingWrite {
  user: AuthUser;
  id: string;
  body: { allowed: boolean; note?: string | undefined };
}
