import type { PaymentMethod } from '@ab/catalog';

/** '' = none picked yet: the receipt says which one, so none is preselected. */
export type MethodChoice = PaymentMethod | '';

export interface MethodFieldProps {
  value: PaymentMethod | undefined;
  onChange: (method: PaymentMethod) => void;
  error?: string | undefined;
}
