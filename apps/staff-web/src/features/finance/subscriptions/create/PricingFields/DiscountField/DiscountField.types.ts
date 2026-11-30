import type { ReactNode } from 'react';
import type { PricingFieldsProps } from '@/features/finance/subscriptions/create/PricingFields/PricingFields.types';

export interface DiscountFieldProps extends Pick<PricingFieldsProps, 'form' | 'set'> {
  discounts?: readonly number[] | undefined;
  extra?: ReactNode;
}
