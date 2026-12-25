import type { AuthUser } from '@/common/auth/verify-token';

export interface EditorWrite<B> {
  user: AuthUser;
  id: string;
  body: B;
}
