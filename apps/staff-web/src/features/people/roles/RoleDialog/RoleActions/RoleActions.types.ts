import type { RoleView } from '@/features/people/roles/api';

export interface RoleActionsProps {
  formId: string;
  canDelete: boolean;
  /** The first press arms the delete; the second deletes. */
  confirming: boolean;
  deleting: boolean;
  onDelete: () => void;
  resettable: RoleView | null;
  onReset: (role: RoleView) => void;
  onResetError: (error: unknown) => void;
  saving: boolean;
  onClose: () => void;
}
