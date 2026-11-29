import type { MuteSource } from '@ab/schedule';
import type { AuthUser } from '@/common/auth/verify-token';

export interface MuteInput {
  user: AuthUser;
  /** The lesson id, or the internal meeting id. */
  id: string;
  identity: string;
  source: MuteSource;
}
