import type { UserDetail, UserRoleOption } from '@ab/shared';

export interface UserEditorProps {
  user: UserDetail;
  options: readonly UserRoleOption[];
  canWrite: boolean;
}
