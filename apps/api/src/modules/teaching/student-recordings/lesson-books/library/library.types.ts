import type { BookUploadStart } from '@ab/shared';
import type { AuthUser } from '@/common/auth/verify-token';

export interface UploadCall {
  user: AuthUser;
  body: BookUploadStart;
}

export interface BookCall {
  user: AuthUser;
  id: string;
}
