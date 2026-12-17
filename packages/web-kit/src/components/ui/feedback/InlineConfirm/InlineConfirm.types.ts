export interface InlineConfirmProps {
  /** The question, in plain words: what the confirm does. */
  message: string;
  /** Named by its verb; defaults to confirm. */
  confirmLabel?: string | undefined;
  cancelLabel?: string | undefined;
  onConfirm: () => void;
  onCancel: () => void;
  /** The confirm request runs: the confirm waits. */
  busy?: boolean | undefined;
  /** «danger»: the confirm deletes or cancels something, so it is the outlined danger. */
  tone?: 'primary' | 'danger' | undefined;
}
