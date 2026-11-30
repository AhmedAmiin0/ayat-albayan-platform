import type { UserDetail, UserRoleOption } from '@ab/shared';

export interface UserEditorProps {
  user: UserDetail;
  options: readonly UserRoleOption[];
  canWrite: boolean;
  onClose: () => void;
  onDone: (message: string) => void;
}
