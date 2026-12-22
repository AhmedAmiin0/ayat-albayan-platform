export interface ViewNameDialogProps {
  title: string;
  /** The name now; '' for a new view. */
  initial: string;
  onSave: (name: string) => Promise<unknown>;
  onClose: () => void;
}
