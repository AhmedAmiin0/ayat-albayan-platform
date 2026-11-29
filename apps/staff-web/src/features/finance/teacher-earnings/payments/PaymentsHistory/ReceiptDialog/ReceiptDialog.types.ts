import type { TeacherPaymentView } from '@ab/money';
import type { Scope } from '@/features/finance/teacher-earnings/api';

export interface ReceiptDialogProps {
  scope: Scope;
  payment: TeacherPaymentView;
  onClose: () => void;
}
