import type { ResetStep } from '@/ops/roles/role.schemas';

export interface RoleResetProps {
  reset: ResetStep;
  resetting: boolean;
  onAskReset: () => void;
  onCancelReset: () => void;
  onReset: () => void;
}
