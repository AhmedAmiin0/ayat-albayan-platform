import type { AuthUser } from '@/common/auth/verify-token';

/** A bulk request's parsed body and who sent it. */
export interface CrmBulkCall<B> {
  body: B;
  user: AuthUser;
}
