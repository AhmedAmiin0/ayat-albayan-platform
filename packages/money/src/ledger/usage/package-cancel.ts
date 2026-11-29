import { z } from 'zod';
import type { SubscriptionStatus } from '@ab/catalog';
import { subscriptionViewSchema } from '../subscription-view.schemas';

// A package made by mistake is cancelled, never deleted, only when nothing is paid or held on it;
// its booked future lessons are cancelled with it (migration 20261129000100).

/** POST /subscriptions/:id/cancel and POST /sales/subscriptions/:id/cancel. */
export const subscriptionCancelSchema = z.strictObject({
  reason: z.string().trim().max(500).optional(),
  /** The booked lessons the person saw; required to match when any are booked (409 has_lessons). */
  lessons: z.number().int().min(0).optional(),
});
export type SubscriptionCancel = z.infer<typeof subscriptionCancelSchema>;

/** POST /subscriptions/:id/cancel: the package and how many booked lessons went with it. */
export const subscriptionCancelledSchema = subscriptionViewSchema.extend({
  cancelled_lessons: z.number().int().min(0),
});
export type SubscriptionCancelled = z.infer<typeof subscriptionCancelledSchema>;

export type CancelBlock = 'already_cancelled' | 'has_payments' | 'has_lessons' | 'has_commission';

export interface CancelFacts {
  status: SubscriptionStatus;
  /** Net paid (payments − refunds) in the package currency. */
  paid: number;
  /**
   * Lessons that stay it: held or past ones on its rules, plus the lessons it used FIFO
   * (v_subscription_balance).
   */
  held: number;
  /**
   * A later live priced package of the student already has an assistant commission (kind 'renewal'
   * by this one).
   */
  laterCommission?: boolean;
}

/** Why the package may not be cancelled (the 409 code), or null when it may. */
export function cancelBlock(facts: CancelFacts): CancelBlock | null {
  if (facts.status === 'cancelled') return 'already_cancelled';
  if (facts.paid !== 0) return 'has_payments';
  if (facts.held > 0) return 'has_lessons';
  if (facts.laterCommission) return 'has_commission';
  return null;
}

export const isCancelled = (p: { status: SubscriptionStatus }): boolean => p.status === 'cancelled';

/** Every package but an unused cancel counts for money (migration 991). */
export const countsForMoney = (p: {
  status: SubscriptionStatus;
  cancel_kind?: string | null;
}): boolean => p.status !== 'cancelled' || p.cancel_kind === 'stopped';

/** countsForMoney as a PostgREST `.or()` filter on subscriptions. */
export const COUNTS_FOR_MONEY = 'status.neq.cancelled,cancel_kind.eq.stopped';

/**
 * The packages that still count (owed, current, alerts, renewals): every one but a cancelled one.
 */
export function livePackages<T extends { status: SubscriptionStatus }>(
  packages: readonly T[],
): T[] {
  return packages.filter((p) => !isCancelled(p));
}

/** The newest active package, else the newest; never a cancelled one; input newest first. */
export function currentPackage<T extends { status: SubscriptionStatus }>(
  newestFirst: readonly T[],
): T | null {
  const live = livePackages(newestFirst);
  return live.find((p) => p.status === 'active') ?? live[0] ?? null;
}

interface CancelRow {
  status: SubscriptionStatus;
  paid: number;
  balance?: { lessons_used: number };
}

/** Cancel needs nothing paid or used; the API checks booked lessons and commission (409). */
export function cancelOffered(p: CancelRow): boolean {
  return (
    !isCancelled(p) && p.paid === 0 && (p.balance === undefined || p.balance.lessons_used === 0)
  );
}
