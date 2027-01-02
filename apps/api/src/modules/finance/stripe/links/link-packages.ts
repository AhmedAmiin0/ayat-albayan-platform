import type { SubscriptionView } from '@ab/money';
import { effectiveLinkStatus } from '@ab/shared';
import { Injectable, Logger } from '@nestjs/common';
import { SubscriptionCancel, SubscriptionCreator } from '@/modules/finance/subscriptions';
import { isLiveLink, statusOf } from './payment-links.mapper';
import { PaymentLinksRepo } from './payment-links.repo';

/** The link's package and the form id the link was made with. */
interface Released {
  subscriptionId: string;
  requestId: string;
}

const isUnpaid = (sub: Pick<SubscriptionView, 'status' | 'paid'>): boolean =>
  sub.status !== 'cancelled' && sub.paid === 0;

/**
 * The unpaid package of a link nobody will pay (cancelled, or expired) is cancelled with the
 * admin's rules (SubscriptionCancel: nothing paid, no lesson), so it is never owed and never makes
 * the student's next package read as a renewal (subscription_commission_kind orders by creation).
 * Only a package the link made (the same client_request_id): one that existed before the link
 * stays, and so does one that another link still sells. A failure is logged.
 */
@Injectable()
export class LinkPackages {
  private readonly log = new Logger(LinkPackages.name);

  constructor(
    private readonly links: PaymentLinksRepo,
    private readonly cancels: SubscriptionCancel,
    private readonly creator: SubscriptionCreator,
  ) {}

  /** The package made with this link's form id still stands unpaid, attached to the link or not. */
  async standing(requestId: string): Promise<boolean> {
    const own = await this.creator.replay(requestId);
    return own !== null && isUnpaid(own);
  }

  /** release for the package made with this form id; whether it still stands unpaid after it. */
  async releaseOwn(requestId: string, actorId: string): Promise<boolean> {
    const own = await this.creator.replay(requestId);
    if (!own) return false;
    await this.release({ subscriptionId: own.id, requestId }, actorId);
    return isUnpaid(await this.cancels.view(own.id));
  }

  async release(link: Released, actorId: string): Promise<void> {
    try {
      const made = await this.links.packageRequestId(link.subscriptionId);
      if (made !== link.requestId) return;
      const before = await this.cancels.view(link.subscriptionId);
      if ((await this.unused(before)) && !(await this.isSoldElsewhere(link, before.student.id)))
        await this.cancels.cancel(before, { actorId, reason: 'payment_link_unused' });
    } catch (e) {
      this.log.warn(
        `payment link package not cancelled: ${e instanceof Error ? e.message : String(e)}`,
      );
    }
  }

  /** Open, nothing paid and no lesson booked: booked lessons mean only a person cancels it. */
  private async unused(before: SubscriptionView): Promise<boolean> {
    if (!isUnpaid(before)) return false;
    return (await this.cancels.check(before)).booked === 0;
  }

  /** A person may have sent a new link for the package while this one was ending. */
  private async isSoldElsewhere(link: Released, studentId: string): Promise<boolean> {
    const now = new Date();
    return (await this.links.forStudent(studentId))
      .filter((other) => other.subscription_id === link.subscriptionId)
      .some((other) => other.client_request_id !== link.requestId && isLiveLink(other, now));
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
      const status = effectiveLinkStatus(
        { status: statusOf(link), expires_at: link.expires_at },
        now,
      );
      if (
        (status === 'expired' || status === 'cancelled') &&
        link.subscription_id &&
        !link.paid_payment_id &&
        !link.processing
      )
        await this.release(
          { subscriptionId: link.subscription_id, requestId: link.client_request_id },
          actorId,
        );
    }
  }
}
