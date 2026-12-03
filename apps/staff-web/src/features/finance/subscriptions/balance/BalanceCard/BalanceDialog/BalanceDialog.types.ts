import type { BalanceCardView } from '@/features/finance/subscriptions/balance/BalanceCard/BalanceCard.types';
import type { StudentLabel as PickedStudent } from '@ab/shared';

export interface BalanceDialogProps {
  card: BalanceCardView;
  student: PickedStudent;
}
