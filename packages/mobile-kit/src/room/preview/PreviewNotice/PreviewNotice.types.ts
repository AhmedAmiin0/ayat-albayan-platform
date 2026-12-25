import type { Refusal } from '../../model/mic.types';

export interface PreviewNoticeProps {
  refusal: Refusal;
  /** Asks the phone again for what the notice names. */
  onAllow: () => void;
}
