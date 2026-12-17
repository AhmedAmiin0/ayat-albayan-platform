import type { RoleView } from '@/features/people/roles/api';

export interface RoleRowProps {
  role: RoleView;
  onEdit: (role: RoleView) => void;
}
