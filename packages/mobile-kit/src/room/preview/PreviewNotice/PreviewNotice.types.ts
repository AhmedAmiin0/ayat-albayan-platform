import type { Refusal } from '../../model/mic';

export interface PreviewNoticeProps {
  refusal: Refusal;
  /** Asks the phone again for what the notice names. */
  onAllow: () => void;
  onSettings: () => void;
}
