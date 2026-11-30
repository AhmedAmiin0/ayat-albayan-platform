import type { ReactNode } from 'react';
import type { PricingForm } from '@/features/finance/subscriptions/create/pricing-form';

export interface PricingFieldsProps {
  form: PricingForm;
  set: (patch: Partial<PricingForm>) => void;
  /** Only these discounts as pills (sales: 0/5/10/15 %); omitted = a free 0–100 number. */
  discounts?: readonly number[];
  discountExtra?: ReactNode;
}
