import {
  linkAmountProblem,
  minLinkAmount,
  type SalesMoneySubscriptionView,
  type SalesPaymentCreate,
  type SalesPaymentRecorded,
  type SalesQuote,
  type SalesQuoteView,
  type SalesReceiptUpload,
  type SalesSubscriptionCreate,
  type SignedUpload,
} from '@ab/shared';
import type { SubscriptionView } from '@ab/money';
import { Injectable } from '@nestjs/common';
import type { AuthUser } from '@/common/auth/verify-token';
import { badRequest, conflict } from '@/common/http/errors';
import { SalesMoneyReads } from './reads';
import {
  assertSalesDiscount,
  SalesMoneyScope,
  SalesMoneyServices,
  toSalesPayment,
  toSalesQuote,
  toSalesSubscription,
} from './shared';
import { salesStartsOn } from './sales-start';
import { loadEnv } from '@/config/env/env';

/** Sales money writes check ownership then reuse the admin's services; no admin confirmation. */
@Injectable()
export class SalesMoney {
  constructor(
    private readonly scope: SalesMoneyScope,
    private readonly services: SalesMoneyServices,
    private readonly reads: SalesMoneyReads,
  ) {}

  async quote(input: SalesQuote, user: AuthUser): Promise<SalesQuoteView> {
    await this.scope.assertRenews(user, input.studentId);
    assertSalesDiscount(input.pricing);
    return toSalesQuote(await this.services.creator.quote({ studentId: input.studentId, pricing: input.pricing }));
  }

  /**
   * The start day: salesStartsOn (docs/16 row 24). A retry of the same form (clientRequestId)
   * returns the stored package before any re-quote (its custom price is checked once, at creation).
   */
  async subscribe(input: SalesSubscriptionCreate, user: AuthUser, now = new Date()): Promise<SalesMoneySubscriptionView> {
    await this.scope.assertRenews(user, input.studentId);
    assertSalesDiscount(input.pricing);
    const startsOn = salesStartsOn(input, user, now);
    const replay = await this.services.creator.replay(input.clientRequestId);
    const view = replay ?? (await this.create(input, { startsOn, actorId: user.id }));
    // A clientRequestId already used for another student replays that package: never show it here.
    if (view.student.id !== input.studentId) throw conflict('client_request_reused');
    return toSalesSubscription(view);
  }

  private async create(
    input: SalesSubscriptionCreate,
    at: { startsOn: string; actorId: string },
  ): Promise<SubscriptionView> {
    // alreadyStarted is not a column
    const { studentId, pricing, clientRequestId, lessonsUsedBefore, customPrice } = input;
    const { startsOn } = at;
    const create = {
      ...{ studentId, pricing, clientRequestId, startsOn, lessonsUsedBefore },
      expectedPrice: input.expectedPrice,
    };
    if (customPrice === undefined) return this.services.creator.create(create, at.actorId);
    await this.assertCustomPrice(input, customPrice);
    return this.services.creator.create({ ...create, customPrice }, at.actorId);
  }

  /** Any amount > 0; capped only when STRIPE_MAX_DISCOUNT_PCT is set (400 discount_too_large). */
  private async assertCustomPrice(input: SalesSubscriptionCreate, amount: number): Promise<void> {
    const quote = await this.services.creator.quote(input);
    const maxDiscountPct = loadEnv().STRIPE_MAX_DISCOUNT_PCT ?? null;
    const problem = linkAmountProblem({ amount, reference: quote.afterDiscount, maxDiscountPct });
    const min = minLinkAmount(quote.afterDiscount, maxDiscountPct);
    if (problem) throw badRequest(problem, { min, currency: quote.currency });
  }

  /** Receipt and up to 5 attachments must be this package's; currency must match the package's. */
  async pay(input: SalesPaymentCreate, user: AuthUser): Promise<SalesPaymentRecorded> {
    const { phone, ...payment } = input; // the chat's phone is never a payment column
    const sub = await this.services.receipts.subscription(input.subscriptionId);
    await this.scope.assertRenews(user, sub.student_id);
    if (input.currency !== sub.currency) throw badRequest('currency_mismatch', { currency: sub.currency });
    const view = await this.services.payments.create({ ...payment, kind: 'payment', method: 'bank' }, user.id);
    if (view.subscription_id !== sub.id) throw conflict('client_request_reused');
    const status = await this.reads.studentStatus(sub.student_id);
    return { ...toSalesPayment(view, status), replayed: view.replayed };
  }

  async uploadUrl(input: SalesReceiptUpload, ctx: { user: AuthUser; maxBytes: number }): Promise<SignedUpload> {
    const { phone, ...upload } = input; // the chat's phone is never an upload field
    const sub = await this.services.receipts.subscription(input.subscriptionId);
    await this.scope.assertRenews(ctx.user, sub.student_id);
    return this.services.receipts.uploadUrl(upload, ctx.maxBytes);
  }
}
