import { t } from '@ab/web-kit';
import type { PayMethod } from '@/features/sales/sales-money/subscribe/SalesSubscribeStep.types';

export const PAY_METHODS: { value: PayMethod; label: string }[] = [
  { value: 'bank', label: t.enums.paymentMethod.bank },
  { value: 'online', label: t.salesMoney.payOnline },
];
