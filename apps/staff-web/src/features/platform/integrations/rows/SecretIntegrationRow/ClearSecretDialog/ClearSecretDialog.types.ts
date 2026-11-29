export interface ClearSecretDialogProps {
  label: string;
  pending: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}
