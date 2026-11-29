import { effectiveLinkStatus, type PaymentLinkForPackage, type PaymentLinkView } from '@ab/shared';
import type { SubscriptionView } from '@ab/money';
import { Injectable } from '@nestjs/common';
import { isAdmin } from '@/common/auth/roles';
import type { AuthUser } from '@/common/auth/verify-token';
import { conflict, notFound } from '@/common/http/errors';
import { SubscriptionsService } from '@/modules/finance/subscriptions';
import { LinkCreateDeps, LinkDeps } from './link-deps';
import { newLinkToken } from './link-ids';
import { statusOf } from './payment-links.mapper';
import type { LinkRow } from './payment-links.repo';

/**
 * A card link for a package that already exists (AB-1092): unpaid, nothing paid, no open link.
 * It takes the package's own price, lessons and duration and makes no package; the link does not
 * own the package, so letting it expire never cancels it. A currency the Stripe account cannot
 * charge converts the package itself to SAR at the pegs (LinkCharge.forPackage).
 */
@Injectable()
export class LinkForPackage {
  constructor(
    private readonly deps: LinkDeps,
    private readonly extra: LinkCreateDeps,
    private readonly subs: SubscriptionsService,
  ) {}

  async create(
    input: PaymentLinkForPackage,
    user: AuthUser,
    now = new Date(),
  ): Promise<PaymentLinkView> {
    const sub = await this.extra.packages.subscription(input.subscriptionId);
    if (!isAdmin(user)) await this.extra.sales.scope.assertOwns(user, sub.student.id);
    const replay = await this.deps.links.byRequest(input.clientRequestId);
    if (replay) return this.replayed(replay, { input, user });
    await this.assertLinkable(sub, now);
    const charged = await this.charged(sub, user);
    const row = await this.deps.links.insert({
      token: newLinkToken(),
      student_id: sub.student.id,
      subscription_id: sub.id,
      kind: await this.kindOf(sub),
      package: charged.package,
      lessons: charged.lessons_total,
      duration: charged.duration,
      amount: charged.price,
      reference_price: charged.price,
      currency: charged.currency,
      created_by: user.id,
      client_request_id: input.clientRequestId,
      owns_package: false,
    });
    const after = {
      subscription_id: sub.id,
      amount: row.amount,
      currency: row.currency,
      existing: true,
    };
    const audit = {
      actorId: user.id,
      entity: 'payment_links',
      entityId: row.id,
      action: 'create',
      after,
    };
    await this.deps.audit.record(audit);
    return this.deps.views.one(row, now);
  }

  /** The package as the card charges it: its own, or converted to SAR (LinkCharge.forPackage). */
  private async charged(sub: SubscriptionView, user: AuthUser): Promise<SubscriptionView> {
    const charge = await this.extra.charge.forPackage(sub);
    return charge ? this.subs.chargeIn(sub.id, charge, user.id) : sub;
  }

  /** A renewal once the student has another priced package. */
  private async kindOf(sub: SubscriptionView): Promise<'new' | 'renewal'> {
    const student = await this.deps.links.student(sub.student.id);
    const others = (student?.priced ?? []).filter((id) => id !== sub.id);
    return others.length > 0 ? 'renewal' : 'new';
  }

  /** 409 subscription_cancelled, already_paid, not_unpaid or open_link_exists. */
  private async assertLinkable(sub: SubscriptionView, now: Date) {
    if (sub.status === 'cancelled') throw conflict('subscription_cancelled');
    if (sub.paid !== 0) throw conflict('already_paid');
    if (sub.status !== 'unpaid') throw conflict('not_unpaid');
    const links = await this.deps.links.forStudent(sub.student.id);
    const open = links.some((l) => l.subscription_id === sub.id && isOpen(l, now));
    if (open) throw conflict('open_link_exists');
  }

  /** Someone else's request id is never replayed to her. */
  private async replayed(
    replay: LinkRow,
    ctx: { input: PaymentLinkForPackage; user: AuthUser },
  ): Promise<PaymentLinkView> {
    const mine = replay.created_by === ctx.user.id;
    if (!mine || replay.subscription_id !== ctx.input.subscriptionId)
      throw conflict('client_request_reused');
    const row = await this.deps.links.get(replay.id);
    if (!row) throw notFound('link_not_found');
    return this.deps.views.one(row);
  }
}

const isOpen = (link: LinkRow, now: Date): boolean =>
  effectiveLinkStatus({ status: statusOf(link), expires_at: link.expires_at }, now) === 'open';
