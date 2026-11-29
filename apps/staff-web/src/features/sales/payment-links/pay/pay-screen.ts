import type { PublicPaymentLink } from '@ab/shared';

/** Where Stripe sent the payer back: `?done=1` (paid) or `?cancelled=1` (left the checkout). */
export interface PayReturn {
  done?: true;
  cancelled?: true;
}

export type PayScreen = 'open' | 'back' | 'thanks' | PublicPaymentLink['status'];

const openScreen = (back: PayReturn): PayScreen =>
  (back.done && 'thanks') || (back.cancelled && 'back') || 'open';

/** After `done` an open link waits for the webhook without a second pay button. */
export function payScreen(status: PublicPaymentLink['status'], back: PayReturn): PayScreen {
  if (status === 'open') return openScreen(back);
  if (status === 'paid' && back.done) return 'thanks';
  return status;
}

/** The route's search: only `done=1` / `cancelled=1` count, anything else is dropped. */
export function parsePayReturn(search: Record<string, unknown>): PayReturn {
  const on = (v: unknown) => v === 1 || v === '1';
  return {
    ...(on(search.done) ? { done: true } : {}),
    ...(on(search.cancelled) ? { cancelled: true } : {}),
  };
}
