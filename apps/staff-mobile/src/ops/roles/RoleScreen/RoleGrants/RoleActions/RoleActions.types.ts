import type { ResetStep } from '@/ops/roles/role.schemas';

export interface RoleActionsProps {
  /** The draft differs from the saved grants. */
  dirty: boolean;
  reset: ResetStep;
  saving: boolean;
  resetting: boolean;
  error: string | undefined;
  /** What the last write did, until the next change. */
  notice: string | undefined;
  onSave: () => void;
  onAskReset: () => void;
  onCancelReset: () => void;
  onReset: () => void;
}
