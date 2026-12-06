import type { FormMessages } from '@ab/client-core';
import type { usePayDialog } from '@/features/finance/teacher-earnings/payments/PayDialog/use-pay-dialog';

export interface PayFieldsProps {
  form: ReturnType<typeof usePayDialog>['form'];
  messages: FormMessages;
  today: string;
  dayHint: string;
}
