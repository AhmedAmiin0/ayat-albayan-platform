import type { MicOff } from '../../../model/mic.types';

export interface MicNoticeProps {
  off: MicOff;
  /** Asks the phone again, or turns the microphone on. */
  onFix: () => void;
  onClose: () => void;
}
