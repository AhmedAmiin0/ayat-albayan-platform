import type { AuthUser } from '@/common/auth/verify-token';

export interface ShareGrantInput {
  user: AuthUser;
  /** The lesson id, or the internal meeting id. */
  id: string;
  identity: string;
  allow: boolean;
}
