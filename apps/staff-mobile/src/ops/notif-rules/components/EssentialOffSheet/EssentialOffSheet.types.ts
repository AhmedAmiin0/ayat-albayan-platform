export interface EssentialOffSheetProps {
  name: string;
  busy: boolean;
  error: string | undefined;
  onConfirm: (confirmText: string) => void;
  onClose: () => void;
}
