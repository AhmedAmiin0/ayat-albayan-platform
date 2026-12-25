/** Why a picked file is refused on the phone, before any upload. */
export type ReceiptProblem = 'not_pdf' | 'too_large';

export interface PickRules {
  /** A PDF over it is refused unread: its bytes would fill the phone's memory. */
  maxBytes: number;
  /** Says why a picked file was answered with null; backing out says nothing. */
  onRefused: (problem: ReceiptProblem) => void;
}
