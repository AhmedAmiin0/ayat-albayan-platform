import type { PaymentKind } from '@ab/catalog';

/** What a payment is recorded on: payments and refunds of a package share no id. */
export const paymentTarget = (kind: PaymentKind, { id }: { id: string }): string => `${kind} ${id}`;
