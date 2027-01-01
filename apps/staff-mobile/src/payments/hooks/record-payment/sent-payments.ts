import type { Mutation } from '@tanstack/react-query';
import { z } from 'zod';
import type { SentPayment } from './record-payment.types';

/** The payments of two packages share neither an id nor an answer. */
export const paymentTarget = (subscriptionId: string): string => `payment ${subscriptionId}`;

const paymentVariables = z.object({
  input: z.object({
    subscriptionId: z.string(),
    student: z.object({ id: z.string() }),
    amount: z.number(),
    currency: z.string(),
  }),
  mark: z.object({ target: z.string(), clientRequestId: z.string(), standing: z.number() }),
});

/** Nothing for any other save the app remembers. */
export function sentPaymentOf({ state }: Pick<Mutation, 'state'>): SentPayment[] {
  const { data } = paymentVariables.safeParse(state.variables);
  if (data?.mark.target !== paymentTarget(data?.input.subscriptionId ?? '')) return [];
  const { input, mark } = data;
  return [
    {
      studentId: input.student.id,
      subscriptionId: input.subscriptionId,
      amount: input.amount,
      currency: input.currency,
      clientRequestId: mark.clientRequestId,
      standing: mark.standing,
      status: state.status,
    },
  ];
}
