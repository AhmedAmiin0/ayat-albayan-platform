import {
  minLinkAmount,
  type PaymentLinkCreate,
  type PaymentLinkQuote,
  type PaymentLinkQuoteView,
  type PaymentLinkView,
} from '@ab/shared';
import { Injectable } from '@nestjs/common';
import type { AuthUser } from '@/common/auth/verify-token';
import { isAdmin } from '@/common/auth/roles';
import { conflict, notFound } from '@/common/http/errors';
import { toSalesQuote } from '@/modules/sales/sales-money';
import { loadEnv } from '@/config/env/env';
import { LinkCreateDeps, LinkDeps } from '@/modules/finance/stripe/links/link-deps';
import type { LinkRow } from '@/modules/finance/stripe/links/payment-links.repo';
import { LinkExisting } from './link-existing';
import { LinkNewPackage } from './link-new-package';

/** A link with a new package, or for the student's open unpaid one; retries are idempotent. */
@Injectable()
export class LinkCreate {
  constructor(
    private readonly deps: LinkDeps,
    private readonly fresh: LinkNewPackage,
    private readonly existing: LinkExisting,
    private readonly extra: LinkCreateDeps,
  ) {}

  async quote(input: PaymentLinkQuote, now = new Date()): Promise<PaymentLinkQuoteView> {
    const [quote, open_packages] = await Promise.all([
      this.extra.charge.quote(input),
      this.existing.openPackages(input.studentId, now),
    ]);
    const max_discount_pct = loadEnv().STRIPE_MAX_DISCOUNT_PCT ?? null;
    const min_amount = minLinkAmount(quote.afterDiscount, max_discount_pct);
    const converted_from = quote.converted_from?.currency ?? null;
    const original = quote.converted_from
      ? {
          amount: quote.converted_from.quote.afterDiscount,
          currency: quote.converted_from.currency,
        }
      : null;
    const view = { max_discount_pct, min_amount, converted_from, original, open_packages };
    return { quote: toSalesQuote(quote), ...view };
  }

  async create(
    input: PaymentLinkCreate,
    user: AuthUser,
    now = new Date(),
  ): Promise<PaymentLinkView> {
    await this.mayAssign(input, user);
    const replay = await this.deps.links.byRequest(input.clientRequestId);
    if (replay) return this.replayed(replay, input, user);
    await this.ensureTeacher(input);
    const row = await this.made(input, user, now);
    const { student_id, subscription_id, kind, amount, reference_price, currency } = row;
    const after = { student_id, subscription_id, kind, amount, reference_price, currency };
    const audit = { actorId: user.id, entity: 'payment_links', entityId: row.id, action: 'create' };
    await this.deps.audit.record({ ...audit, after });
    await this.assign(input, user);
    return this.deps.views.one(row, now);
  }

  private made(input: PaymentLinkCreate, user: AuthUser, now: Date): Promise<LinkRow> {
    const { subscriptionId } = input;
    return subscriptionId
      ? this.existing.insert(input, { subscriptionId, actorId: user.id, now })
      : this.fresh.insert(input, user, now);
  }

  /**
   * Own student only while SalesOwnershipRule enforces (a teacher to assign, or an existing
   * package to pay); sales.renew_any never widens it.
   */
  private async mayAssign(input: PaymentLinkCreate, user: AuthUser): Promise<void> {
    if ((input.teacherId || input.subscriptionId) && !isAdmin(user)) {
      await this.extra.sales.scope.assertOwns(user, input.studentId);
    }
  }

  private async ensureTeacher({ studentId, teacherId }: PaymentLinkCreate): Promise<void> {
    if (teacherId) await this.extra.sales.teachers.ensure({ studentId, teacherId });
  }

  private async assign(input: PaymentLinkCreate, user: AuthUser): Promise<void> {
    const { studentId, teacherId } = input;
    if (teacherId)
      await this.extra.sales.teachers.assign({ studentId, teacherId, actorId: user.id });
  }

  /**
   * Someone else's form id (or another student's) is never replayed to her; a retry after a
   * failed assignment assigns now.
   */
  private async replayed(
    replay: LinkRow,
    input: PaymentLinkCreate,
    user: AuthUser,
  ): Promise<PaymentLinkView> {
    const mine = replay.created_by === user.id && replay.student_id === input.studentId;
    if (!mine) throw conflict('client_request_reused');
    const row = await this.deps.links.get(replay.id);
    if (!row) throw notFound('link_not_found');
    const { studentId, teacherId } = input;
    if (teacherId) await this.extra.sales.teachers.assertFits({ studentId, teacherId });
    await this.assign(input, user);
    return this.deps.views.one(row);
  }
}
