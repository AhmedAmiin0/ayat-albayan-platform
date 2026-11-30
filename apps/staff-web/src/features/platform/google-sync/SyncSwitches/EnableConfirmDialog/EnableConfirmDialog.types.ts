export interface EnableConfirmDialogProps {
  pending: boolean;
  failed: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}
