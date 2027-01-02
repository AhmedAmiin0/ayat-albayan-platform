export interface DialogActionsProps {
  /** How many are chosen. */
  count: number;
  busy: boolean;
  onSend: () => void;
  /** The answer is on the screen: there is nothing left but to close. */
  isDone: boolean;
  onClose: () => void;
}
