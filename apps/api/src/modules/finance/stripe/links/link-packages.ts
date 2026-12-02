import type { SubscriptionView } from '@ab/money';
import { effectiveLinkStatus } from '@ab/shared';
import { Injectable, Logger } from '@nestjs/common';
import { SubscriptionCancel } from '@/modules/finance/subscriptions';
import { statusOf } from './payment-links.mapper';
import { PaymentLinksRepo, type LinkRow } from './payment-links.repo';

/** The link's package and the form id the link was made with. */
interface Released {
  subscriptionId: string;
  requestId: string;
}

const CLOSED: ReadonlySet<string> = new Set(['expired', 'cancelled']);

/** Expired or cancelled, never paid, and no payment under way. */
function isUnpayable(link: LinkRow, now: Date): boolean {
  const status = effectiveLinkStatus({ status: statusOf(link), expires_at: link.expires_at }, now);
  return CLOSED.has(status) && !link.paid_payment_id && !link.processing;
}

/**
 * The unpaid package of a link nobody will pay (cancelled, or expired) is cancelled with the
 * admin's rules (SubscriptionCancel: nothing paid, no lesson), so it is never owed and never makes
 * the student's next package read as a renewal (subscription_commission_kind orders by creation).
 * Only a package the link made (the same client_request_id): one that existed before the link
 * stays. A failure is logged.
 */
@Injectable()
export class LinkPackages {
  private readonly log = new Logger(LinkPackages.name);

  constructor(
    private readonly links: PaymentLinksRepo,
    private readonly cancels: SubscriptionCancel,
  ) {}

  async release(link: Released, actorId: string): Promise<void> {
    try {
      const made = await this.links.packageRequestId(link.subscriptionId);
      if (made !== link.requestId) return;
      const before = await this.cancels.view(link.subscriptionId);
      if (await this.unused(before))
        await this.cancels.cancel(before, { actorId, reason: 'payment_link_unused' });
    } catch (e) {
      this.log.warn(
        `payment link package not cancelled: ${e instanceof Error ? e.message : String(e)}`,
      );
    }
  }

  /** Open, nothing paid and no lesson booked: booked lessons mean only a person cancels it. */
  private async unused(before: SubscriptionView): Promise<boolean> {
    if (before.status === 'cancelled' || before.paid !== 0) return false;
    return (await this.cancels.check(before)).booked === 0;
  }

  /** Blocked when cancelled or partly paid, so the link is never paid twice. */
  async blocked(subscriptionId: string): Promise<'subscription_cancelled' | 'already_paid' | null> {
    const sub = await this.cancels.view(subscriptionId);
    if (sub.status === 'cancelled') return 'subscription_cancelled';
    return sub.paid > 0 ? 'already_paid' : null;
  }

  /** Before a new link: the packages of the student's earlier links that can no longer be paid. */
  async releaseStale(studentId: string, actorId: string, now = new Date()): Promise<void> {
    for (const link of await this.links.forStudent(studentId)) {
      if (link.subscription_id && isUnpayable(link, now))
        await this.release(
          { subscriptionId: link.subscription_id, requestId: link.client_request_id },
          actorId,
        );
    }
  }
}
