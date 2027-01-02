export interface ResidenceAskProps {
  /** null: this caller changes nothing, so the question alone shows. */
  onAnswer: (() => void) | null;
}
