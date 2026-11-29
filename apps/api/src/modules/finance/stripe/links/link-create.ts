import {
  minLinkAmount,
  type PaymentLinkCreate,
  type PaymentLinkQuote,
  type PaymentLinkQuoteView,
  type PaymentLinkView,
} from '@ab/shared';
import { Injectable } from '@nestjs/common';
import type { AuthUser } from '@/common/auth/verify-token';
import { badRequest, conflict, notFound } from '@/common/http/errors';
import { salesStartsOn, toSalesQuote } from '@/modules/sales/sales-money';
import { SubscriptionCreator } from '@/modules/finance/subscriptions';
import { loadEnv } from '@/config/env/env';
import { assertAgreedAmount } from './link-amount';
import { toLinkInsert } from './link-row';
import { LinkCreateDeps, LinkDeps } from './link-deps';
import type { LinkRow } from './payment-links.repo';
import { isAdmin } from '@/common/auth/roles';

/** Package built like a new subscription at the agreed price (docs/30); retries idempotent. */
@Injectable()
export class LinkCreate {
  constructor(
    private readonly deps: LinkDeps,
    private readonly creator: SubscriptionCreator,
    private readonly extra: LinkCreateDeps,
  ) {}

  async quote(input: PaymentLinkQuote): Promise<PaymentLinkQuoteView> {
    const quote = await this.extra.charge.quote(input);
    const max_discount_pct = loadEnv().STRIPE_MAX_DISCOUNT_PCT ?? null;
    return {
      quote: toSalesQuote(quote),
      max_discount_pct,
      min_amount: minLinkAmount(quote.afterDiscount, max_discount_pct),
      converted_from: quote.converted_from?.currency ?? null,
    };
  }

  async create(
    input: PaymentLinkCreate,
    user: AuthUser,
    now = new Date(),
  ): Promise<PaymentLinkView> {
    await this.mayAssign(input, user);
    const replay = await this.deps.links.byRequest(input.clientRequestId);
    if (replay) return this.replayed(replay, input, user);
    const startsOn = salesStartsOn(input, user, now);
    await this.extra.packages.releaseStale(input.studentId, user.id, now);
    // Read after the release: a stale link's package never makes this one a renewal (the
    // attribution's own rule).
    const priced = await this.pricedPackages(input);
    const quote = await this.extra.charge.quote(input);
    const amount = this.extra.charge.agreed(input, quote);
    const agreed = { amount, currency: quote.currency };
    assertAgreedAmount(agreed, quote, loadEnv().STRIPE_MAX_DISCOUNT_PCT ?? null);
    const reference = quote.afterDiscount;
    const { studentId, pricing, clientRequestId, lessonsUsedBefore, teacherId } = input;
    if (teacherId) await this.extra.sales.teachers.ensureActive(teacherId);
    const create = { studentId, pricing, clientRequestId, startsOn, lessonsUsedBefore };
    const sub = await this.creator.create(create, user.id, { price: amount, quote });
    if (sub.student.id !== input.studentId) throw conflict('client_request_reused');
    const ctx = { priced, reference, userId: user.id };
    const row = await this.deps.links.insert(toLinkInsert({ ...input, amount }, sub, ctx));
    await this.audited(row, reference, user.id);
    await this.assign(input, user);
    return this.deps.views.one(row, now);
  }

  /** The student's priced packages; a renewal needs one. */
  private async pricedPackages(input: PaymentLinkCreate): Promise<string[]> {
    const student = await this.deps.links.student(input.studentId);
    if (!student) throw notFound('student_not_found');
    if (input.kind === 'renewal' && student.priced.length === 0) throw badRequest('not_a_renewal');
    return student.priced;
  }

  private async audited(row: LinkRow, reference: number, actorId: string): Promise<void> {
    const { student_id, subscription_id, kind, amount, currency } = row;
    const after = {
      student_id,
      subscription_id,
      kind,
      amount,
      reference_price: reference,
      currency,
    };
    await this.deps.audit.record({
      actorId,
      entity: 'payment_links',
      entityId: row.id,
      action: 'create',
      after,
    });
  }

  /** Own student only while SalesOwnershipRule enforces; sales.renew_any never widens it. */
  private async mayAssign(input: PaymentLinkCreate, user: AuthUser): Promise<void> {
    if (input.teacherId && !isAdmin(user)) {
      await this.extra.sales.scope.assertOwns(user, input.studentId);
    }
  }

  private async assign(input: PaymentLinkCreate, user: AuthUser): Promise<void> {
    const { studentId, teacherId } = input;
    if (teacherId)
      await this.extra.sales.teachers.assign({ studentId, teacherId, actorId: user.id });
  }

  /**
   * Someone else's form id (or another student's) is never replayed to her; a retry after a failed
   * assignment assigns now.
   */
  private async replayed(
    replay: LinkRow,
    input: PaymentLinkCreate,
    user: AuthUser,
  ): Promise<PaymentLinkView> {
    if (replay.created_by !== user.id || replay.student_id !== input.studentId)
      throw conflict('client_request_reused');
    const row = await this.deps.links.get(replay.id);
    if (!row) throw notFound('link_not_found');
    await this.assign(input, user);
    return this.deps.views.one(row);
  }
}
