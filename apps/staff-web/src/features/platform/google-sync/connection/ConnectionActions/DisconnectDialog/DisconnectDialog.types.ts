export interface DisconnectDialogProps {
  pending: boolean;
  failed: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}
