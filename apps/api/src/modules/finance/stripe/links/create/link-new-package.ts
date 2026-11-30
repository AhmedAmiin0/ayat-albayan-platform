import { originalOfLink } from '@ab/money';
import type { PaymentLinkCreate } from '@ab/shared';
import { Injectable } from '@nestjs/common';
import type { AuthUser } from '@/common/auth/verify-token';
import { badRequest, conflict, notFound } from '@/common/http/errors';
import { salesStartsOn } from '@/modules/sales/sales-money';
import { SubscriptionCreator } from '@/modules/finance/subscriptions';
import { LinkCreateDeps, LinkDeps } from '@/modules/finance/stripe/links/link-deps';
import type { LinkRow } from '@/modules/finance/stripe/links/payment-links.repo';
import { assertLinkAmount } from './link-amount';
import { toLinkInsert } from './link-row';

/**
 * A link with its own package, built like a new subscription at the agreed price (docs/30), in
 * the currency the card is charged in (LinkCharge).
 */
@Injectable()
export class LinkNewPackage {
  constructor(
    private readonly deps: LinkDeps,
    private readonly creator: SubscriptionCreator,
    private readonly extra: LinkCreateDeps,
  ) {}

  async insert(input: PaymentLinkCreate, user: AuthUser, now: Date): Promise<LinkRow> {
    const startsOn = salesStartsOn(input, user, now);
    await this.extra.packages.releaseStale(input.studentId, user.id, now);
    // Read after the release: a stale link's package never makes this one a renewal.
    const student = await this.deps.links.student(input.studentId);
    if (!student) throw notFound('student_not_found');
    if (input.kind === 'renewal' && student.priced.length === 0) throw badRequest('not_a_renewal');
    const quote = await this.extra.charge.quote(input);
    const amount = this.extra.charge.agreed(input, quote);
    const reference = quote.afterDiscount;
    assertLinkAmount({ amount, currency: quote.currency }, { reference, currency: quote.currency });
    const { studentId, pricing, clientRequestId, lessonsUsedBefore } = input;
    const create = { studentId, pricing, clientRequestId, startsOn, lessonsUsedBefore };
    const sub = await this.creator.create(create, user.id, { price: amount, quote });
    if (sub.student.id !== input.studentId) throw conflict('client_request_reused');
    // The kind is read after create: a retry that replays its own orphan package (the link
    // insert failed) must not count it as a renewal.
    const original = originalOfLink({
      charged: amount,
      converted: quote.converted_from,
      asked: input,
    });
    const terms = { input, amount, actorId: user.id, reference, priced: student.priced, original };
    return this.deps.links.insert(toLinkInsert(sub, terms));
  }
}
