import type { PaymentDraft } from '@/payments/lib/payment-form';

export interface PaymentProofProps {
  draft: PaymentDraft;
  onChange: (patch: Partial<PaymentDraft>) => void;
}
