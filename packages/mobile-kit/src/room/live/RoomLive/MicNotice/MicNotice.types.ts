import type { MicOff } from '../../../model/mic.types';

export interface MicNoticeProps {
  off: MicOff;
  /** Asks the phone again, or turns the microphone on. */
  onFix: () => void;
  /** Opens the phone's settings; back from there, the microphone comes on. */
  onSettings: () => void;
  onClose: () => void;
}
