import type { PricingForm } from '@/features/finance/subscriptions/create/pricing-form';

export interface DurationFieldProps {
  pkg: PricingForm['pkg'];
  /** null = not chosen: the last package had a length that is not sold. */
  value: PricingForm['duration'];
  onChange: (duration: PricingForm['duration']) => void;
}
