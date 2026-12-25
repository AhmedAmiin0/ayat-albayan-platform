export interface ClosingButtonsProps {
  again: (() => void) | undefined;
  /** What `again` does, on its button. */
  words: string;
  onBack: (() => void) | undefined;
  busy: boolean;
}
