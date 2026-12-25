export interface ConfirmDialogProps {
  title: string;
  /** What a yes does, in plain words. */
  text: string;
  yes: string;
  /** What a yes takes away cannot be had again. */
  danger?: boolean;
  onYes: () => void;
  onClose: () => void;
  /** The write behind the yes. */
  write: { isPending: boolean; error: Error | null };
}
