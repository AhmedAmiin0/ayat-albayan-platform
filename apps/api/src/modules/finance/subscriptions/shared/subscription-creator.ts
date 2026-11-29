import type { ChargeQuote, QuoteResponse, SubscriptionCreate, SubscriptionView } from '@ab/money';
import { Injectable } from '@nestjs/common';
import { PricingService } from '@/modules/finance/pricing/pricing.service';
import { notFound } from '@/common/http/errors';
import { subscriptionRow } from '@/modules/finance/subscriptions/list/subscription-row';
import type { SubscriptionQuote } from '@ab/shared';
import { quoteQueryFor } from '@/modules/finance/subscriptions/subscriptions.dto';
import { SubscriptionsRepo } from './subscriptions.repo';
import { SubscriptionsService } from './subscriptions.service';
import { assertUsedBeforeFits } from '@/modules/finance/subscriptions/used-before';
import { RenewalStart } from '@/modules/finance/subscriptions/renewal-start';

/**
 * S2: priced from the catalog with the same quote as /pricing; never a typed price. A retry of the
 * same form (clientRequestId, rule 8) returns the package it already created; only a new one is
 * audited and converts the family's lead (MoneyWrites). The callers gate lessonsUsedBefore
 * (assertUsedBefore); its bound needs the quote's size. `price`: only a Stripe payment link's
 * agreed amount (docs/30), so paying the link in full makes the package paid. The start day is
 * RenewalStart's (after the current package; 409 duplicate_open_package for an identical open one).
 * `quote`: a card link's quote, already converted to the charge currency (original kept in it).
 */
@Injectable()
export class SubscriptionCreator {
  constructor(
    private readonly subs: SubscriptionsRepo,
    private readonly pricing: PricingService,
    private readonly service: SubscriptionsService,
    private readonly starts: RenewalStart,
  ) {}

  async create(
    input: SubscriptionCreate,
    actorId: string,
    opts: { price?: number; now?: Date; quote?: ChargeQuote } = {},
  ): Promise<SubscriptionView> {
    const replay = await this.replay(input.clientRequestId);
    if (replay) return replay;
    const quote = await this.quoteFor(input, opts.quote);
    assertUsedBeforeFits(input.lessonsUsedBefore, quote.lessons);
    const quoted = subscriptionRow(input, quote, actorId);
    const row = { ...quoted, starts_on: await this.starts.startsOn(quoted, opts.now) };
    const created = await this.service.add(
      opts.price === undefined ? row : { ...row, price: opts.price },
      actorId,
    );
    // Lost the race to a retry of the same form: that one created it.
    const view = created ?? (await this.replay(input.clientRequestId));
    if (!view) throw notFound('subscription_not_found');
    return view;
  }

  /**
   * The quote S2 stores. An unknown guardian country is quoted in USD (docs/08 §1): 503
   * fx_unavailable.
   */
  async quote(input: SubscriptionQuote): Promise<QuoteResponse> {
    const student = await this.subs.studentForQuote(input.studentId);
    if (!student) throw notFound('student_not_found');
    const country = input.pricing.country ?? student.country ?? undefined;
    return this.pricing.quote(quoteQueryFor(input.pricing, country));
  }

  private quoteFor(input: SubscriptionCreate, given?: ChargeQuote): Promise<QuoteResponse> {
    return given ? Promise.resolve(given) : this.quote(input);
  }

  /** The package a clientRequestId already created, or null (a caller's checks run after it). */
  async replay(clientRequestId: string | undefined): Promise<SubscriptionView | null> {
    const row = clientRequestId ? await this.subs.byRequest(clientRequestId) : null;
    return row ? this.service.get(row.id) : null;
  }
}
