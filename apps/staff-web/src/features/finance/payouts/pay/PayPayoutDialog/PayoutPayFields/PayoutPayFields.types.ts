import type { PayoutPayForm } from '@/features/finance/payouts/pay/PayPayoutDialog/PayPayoutDialog.types';

export interface PayoutPayFieldsProps {
  form: PayoutPayForm;
  set: (patch: Partial<PayoutPayForm>) => void;
}
