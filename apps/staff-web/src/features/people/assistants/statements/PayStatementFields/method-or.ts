import { PAYMENT_METHODS, type PaymentMethod } from '@ab/catalog';
import { z } from 'zod';

const manualMethod = z.enum(PAYMENT_METHODS);

/** The picked manual payment method, or `fallback` when the value is not one. */
export function methodOr(value: string, fallback: PaymentMethod): PaymentMethod {
  const picked = manualMethod.safeParse(value);
  return picked.success ? picked.data : fallback;
}
