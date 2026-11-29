import type { RoleView, StaffUserView } from '@/features/people/roles/api';

export interface UserRoleRowProps {
  user: StaffUserView;
  choices: readonly RoleView[];
  disabled: boolean;
  onRole: (roleId: string) => void;
}
