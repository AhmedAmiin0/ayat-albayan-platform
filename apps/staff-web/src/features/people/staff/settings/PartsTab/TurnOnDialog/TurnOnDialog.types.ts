import type { HrSwitch } from '@ab/settings';

export interface TurnOnDialogProps {
  part: HrSwitch;
  onYes: (part: HrSwitch) => void;
  onClose: () => void;
}
