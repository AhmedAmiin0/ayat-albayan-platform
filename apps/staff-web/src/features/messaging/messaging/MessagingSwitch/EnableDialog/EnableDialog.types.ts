import type { SendGateView } from '@ab/shared';

export interface EnableDialogProps {
  gate: SendGateView | undefined;
  crmDone: boolean;
  pending: boolean;
  failed: boolean;
  onYes: () => void;
  onClose: () => void;
}
