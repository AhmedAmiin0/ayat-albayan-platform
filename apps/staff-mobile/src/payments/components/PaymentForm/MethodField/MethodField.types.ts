import type { PaymentMethod } from '@ab/catalog';

export interface MethodFieldProps {
  value: PaymentMethod | undefined;
  error: string | undefined;
  onPick: (method: PaymentMethod | '') => void;
}
