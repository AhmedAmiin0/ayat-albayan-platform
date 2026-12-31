import type { MicOffIcon } from '../../../../ui';

export interface DeviceNoticeProps {
  device: 'mic' | 'cam';
  problem: string;
  Icon: typeof MicOffIcon;
  message: string;
  /** Grows each time the line is to be read out again. */
  said: number;
  label: string;
  /** The label in full, where the button's is short. */
  spoken?: string | undefined;
  busy?: boolean;
  onFix: () => void;
  onClose: () => void;
}
