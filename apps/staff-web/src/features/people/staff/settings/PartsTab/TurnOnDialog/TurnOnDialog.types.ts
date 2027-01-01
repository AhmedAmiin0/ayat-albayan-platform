import type { HrSwitch } from '@ab/settings';

export interface TurnOnDialogProps {
  part: HrSwitch;
  onYes: () => void;
  onClose: () => void;
}
