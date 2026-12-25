import type { ChargeQuote, QuoteResponse, SubscriptionCreate, SubscriptionView } from '@ab/money';
import { Injectable } from '@nestjs/common';
import { PricingService } from '@/modules/finance/pricing/pricing.service';
import type { PriceListRow } from '@/modules/finance/price-lists';
import { conflict, notFound } from '@/common/http/errors';
import { subscriptionRow } from '@/modules/finance/subscriptions/list/subscription-row';
import type { SubscriptionQuote } from '@ab/shared';
import { quoteQueryFor } from '@/modules/finance/subscriptions/subscriptions.dto';
import { SubscriptionsRepo } from './subscriptions.repo';
import { SubscriptionsService } from './subscriptions.service';
import { assertUsedBeforeFits } from '@/modules/finance/subscriptions/used-before';
import { CreatorDeps } from './subscription-creator.deps';

interface CreateOpts {
  price?: number;
  now?: Date;
  quote?: ChargeQuote;
}

interface Priced {
  version: PriceListRow;
  quote: QuoteResponse;
}

const agreedPrice = (price: number | undefined): { price?: number } =>
  price === undefined ? {} : { price };

/** A custom price is the admin's own number, so only a catalog price can have moved. */
const priceMoved = (input: SubscriptionCreate, quote: QuoteResponse): boolean =>
  input.customPrice === undefined &&
  input.expectedPrice !== undefined &&
  input.expectedPrice !== quote.afterDiscount;

/**
 * S2: priced with the same quote as /pricing from the student's price version (docs/71 Part 4:
 * pinned, else current; the first package pins it); never a typed price. A retry of the same form
 * (clientRequestId, rule 8) returns the package it already created; only a new one is audited and
 * converts the family's lead (MoneyWrites). The callers gate lessonsUsedBefore (assertUsedBefore);
 * its bound needs the quote's size. `price`: only a Stripe payment link's agreed amount (docs/30),
 * so paying the link in full makes the package paid. The start day is RenewalStart's (409
 * duplicate_open_package for an identical open one). `quote`: a card link's quote, already
 * converted to the charge currency (original kept in it). `expectedPrice` that is no longer the
 * price: 409 price_changed with the new quote, so the form shows it instead of charging it unseen.
 */
@Injectable()
export class SubscriptionCreator {
  constructor(
    private readonly subs: SubscriptionsRepo,
    private readonly pricing: PricingService,
    private readonly service: SubscriptionsService,
    private readonly deps: CreatorDeps,
  ) {}

  async create(
    input: SubscriptionCreate,
    actorId: string,
    opts: CreateOpts = {},
  ): Promise<SubscriptionView> {
    const replay = await this.replayPinned(input);
    if (replay) return replay;
    const { version, quote } = await this.priced(input, opts.quote);
    assertUsedBeforeFits(input.lessonsUsedBefore, quote.lessons);
    const quoted = { ...subscriptionRow(input, quote, actorId), price_list_id: version.id };
    const startsOn = await this.deps.starts.startsOn(quoted, opts.now);
    const row = { ...quoted, starts_on: startsOn, ...agreedPrice(opts.price) };
    const created = await this.service.add(row, actorId);
    await this.deps.tables.pinFirst(input.studentId, version);
    // Lost the race to a retry of the same form: that one created it.
    const view = created ?? (await this.replay(input.clientRequestId));
    if (!view) throw notFound('subscription_not_found');
    return view;
  }

  /** The student's version and its quote; 409 price_changed when the form showed another price. */
  private async priced(input: SubscriptionCreate, given: ChargeQuote | undefined): Promise<Priced> {
    const version = await this.deps.tables.forStudent(input.studentId);
    const quote = given ?? (await this.quoteAt(input, version));
    if (priceMoved(input, quote)) throw conflict('price_changed', { quote });
    return { version, quote };
  }

  /**
   * The quote S2 stores, from the student's version. An unknown guardian country is quoted in USD
   * (docs/08 §1): 503 fx_unavailable.
   */
  async quote(input: SubscriptionQuote): Promise<QuoteResponse> {
    return this.quoteAt(input, await this.deps.tables.forStudent(input.studentId));
  }

  private async quoteAt(input: SubscriptionQuote, version: PriceListRow): Promise<QuoteResponse> {
    const student = await this.subs.studentForQuote(input.studentId);
    if (!student) throw notFound('student_not_found');
    const country = input.pricing.country ?? student.country ?? undefined;
    return this.pricing.quote(quoteQueryFor(input.pricing, country), version);
  }

  /**
   * A replay also pins the student to its package's version: the first try may have stored the
   * package and failed before its pin, and a retry is the only request that comes back. A key a
   * save for another student made (a sibling picked after a lost answer) is 409, never its package.
   */
  private async replayPinned(input: SubscriptionCreate): Promise<SubscriptionView | null> {
    const row = input.clientRequestId ? await this.subs.byRequest(input.clientRequestId) : null;
    if (!row) return null;
    if (row.student_id !== input.studentId) throw conflict('client_request_reused');
    if (row.price_list_id) await this.deps.tables.pinIdIfUnset(input.studentId, row.price_list_id);
    return this.service.get(row.id);
  }

  /** The package a clientRequestId already created, or null (a caller's checks run after it). */
  async replay(clientRequestId: string | undefined): Promise<SubscriptionView | null> {
    const row = clientRequestId ? await this.subs.byRequest(clientRequestId) : null;
    return row ? this.service.get(row.id) : null;
  }
}
