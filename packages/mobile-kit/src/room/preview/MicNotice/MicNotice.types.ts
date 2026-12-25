import type { MicProblem } from '../../model/mic.types';

export interface MicNoticeProps {
  problem: MicProblem;
  /** Asks the phone again, or turns the microphone on. */
  onFix: () => void;
  /** Inside the room it may be put away; before joining it stays. */
  onClose?: () => void;
}
