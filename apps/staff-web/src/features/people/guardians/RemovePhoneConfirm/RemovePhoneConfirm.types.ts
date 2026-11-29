export interface RemovePhoneConfirmProps {
  phone: string;
  pending: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}
