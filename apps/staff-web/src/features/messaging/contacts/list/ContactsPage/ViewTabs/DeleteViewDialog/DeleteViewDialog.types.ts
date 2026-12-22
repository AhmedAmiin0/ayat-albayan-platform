export interface DeleteViewDialogProps {
  text: string;
  busy: boolean;
  error: string | null;
  onDelete: () => void;
  onClose: () => void;
}
