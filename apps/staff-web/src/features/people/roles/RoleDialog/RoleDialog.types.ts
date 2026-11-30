import type { RoleView } from '@/features/people/roles/api';

export interface RoleDialogProps {
  role: RoleView | null;
  onClose: () => void;
}
