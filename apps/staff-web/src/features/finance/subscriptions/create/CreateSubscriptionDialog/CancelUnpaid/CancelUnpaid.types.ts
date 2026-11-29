export interface CancelUnpaidProps {
  subscriptionId: string;
  studentName: string;
  onClose: () => void;
  onDone: () => void;
}
