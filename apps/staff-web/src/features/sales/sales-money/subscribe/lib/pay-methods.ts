import { t } from '@ab/web-kit';
import type { SalesPayMethod as PayMethod } from '@ab/shared';

export const PAY_METHODS: { value: PayMethod; label: string }[] = [
  { value: 'bank', label: t.enums.paymentMethod.bank },
  { value: 'online', label: t.salesMoney.payOnline },
];
