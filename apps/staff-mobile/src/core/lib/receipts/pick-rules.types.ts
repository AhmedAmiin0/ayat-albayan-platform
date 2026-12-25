import type { ReceiptProblem } from './receipt-problem.schemas';

export interface PickRules {
  /** A PDF over it is refused unread: its bytes would fill the phone's memory. */
  maxBytes: number;
  /** Says why a picked file was answered with null; backing out says nothing. */
  onRefused: (problem: ReceiptProblem) => void;
}
