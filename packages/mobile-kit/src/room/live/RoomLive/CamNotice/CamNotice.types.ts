import type { CamOff } from '../../../model/mic';

export interface CamNoticeProps {
  off: CamOff;
  /** Asks the phone again, and turns the camera on once it allows it. */
  onFix: () => void;
  /** Opens the phone's settings; back from there, the camera waits for its button. */
  onSettings: () => void;
  onClose: () => void;
}
