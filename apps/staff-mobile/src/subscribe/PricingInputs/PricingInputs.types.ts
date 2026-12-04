import type { ReactNode } from 'react';
import type { SubscribeForm } from '@/subscribe/subscribe-form';

export interface PricingInputsProps {
  form: SubscribeForm;
  onChange: (patch: Partial<SubscribeForm>) => void;
  /** false (sales): only the site's 0/5/10/15 % pills, no free number. Default true (admin). */
  freeDiscount?: boolean;
  discountExtra?: ReactNode;
}

export type PricingSectionProps = Pick<PricingInputsProps, 'form' | 'onChange'>;

export type DiscountSectionProps = PricingInputsProps & { freeDiscount: boolean };
