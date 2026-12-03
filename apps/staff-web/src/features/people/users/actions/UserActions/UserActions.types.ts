import type { UserDetail } from '@ab/shared';
import type { ActionMode } from '@ab/client-core';

export interface UserActionsProps {
  user: UserDetail;
  onMode: (mode: ActionMode) => void;
  onDone: (message: string) => void;
}
