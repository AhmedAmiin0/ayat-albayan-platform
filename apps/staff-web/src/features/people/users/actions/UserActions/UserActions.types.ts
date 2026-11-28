import type { UserDetail } from '@ab/shared';

export type ActionMode = 'disable' | 'reset' | 'delete';

export interface UserActionsProps {
  user: UserDetail;
  onMode: (mode: ActionMode) => void;
  onDone: (message: string) => void;
}
