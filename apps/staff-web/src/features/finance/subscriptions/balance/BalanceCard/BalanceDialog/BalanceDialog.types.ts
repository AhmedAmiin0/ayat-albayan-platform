import type { BalanceCardView } from '@/features/finance/subscriptions/balance/BalanceCard/BalanceCard.types';
import type { PickedStudent } from '@/features/finance/subscriptions/create/StudentPicker';

export interface BalanceDialogProps {
  card: BalanceCardView;
  student: PickedStudent;
}
