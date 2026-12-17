import type { RoleView, StaffUserView } from '@/features/people/roles/api';

export interface UserRowProps {
  user: StaffUserView;
  /** The staff roles a user may hold. */
  choices: readonly RoleView[];
  pending: boolean;
  onAssign: (roleId: string) => void;
}
