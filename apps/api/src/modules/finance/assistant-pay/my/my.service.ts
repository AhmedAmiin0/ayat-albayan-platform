import type { Page } from '@ab/core';
import type { mySalesRoutes } from '@ab/shared';
import { monthRangeIn } from '@ab/time';
import type { MyCommissionRow, MyEarnings, MyPaymentRow, MyStudentRow } from '@ab/money';
import { Injectable } from '@nestjs/common';
import { can } from '@/common/auth/permissions';
import type { AuthUser } from '@/common/auth/verify-token';
import type { RouteInputOf } from '@/common/http/route';
import { toMyCommission } from './my.commissions.mapper';
import { buildEarnings, frozenLines } from './my.earnings';
import { toMyPayment, toMyStudent } from './my.mapper';
import { MyRepo } from './my.repo';
import { StatementsRepo } from '@/modules/finance/assistant-pay/statements/statements.repo';
import { toStatementView } from '@/modules/finance/assistant-pay/statements/statements.mapper';
import { toTermsView } from '@/modules/finance/assistant-pay/terms/terms.mapper';
import { TermsRepo } from '@/modules/finance/assistant-pay/terms/terms.repo';

type MyCommissionsQuery = RouteInputOf<typeof mySalesRoutes.commissions>['query'];

/**
 * The assistant's own pages (R-ASST-04, R-ASST-06). The profile id comes from the login, never from
 * a parameter.
 */
@Injectable()
export class MyService {
  constructor(
    private readonly queries: MyRepo,
    private readonly terms: TermsRepo,
    private readonly statements: StatementsRepo,
  ) {}

  /**
   * The students I brought, newest first: when, the guardian's phone, whether the first
   * subscription is paid, my commission. No price.
   */
  async students(user: AuthUser): Promise<MyStudentRow[]> {
    // The phone only for a holder of inbox.read (chatPhone): she sees it in the chats anyway.
    const phones = can(user, 'inbox.read')
      ? this.queries.guardianPhones(user.id)
      : Promise.resolve(new Map<string, string>());
    const [rows, byStudent] = await Promise.all([this.queries.students(user.id), phones]);
    return rows.flatMap((r) => toMyStudent(r, byStudent) ?? []);
  }

  /** Only the payments I recorded. */
  async payments(user: AuthUser): Promise<MyPaymentRow[]> {
    return (await this.queries.payments(user.id)).map(toMyPayment);
  }

  async commissions(user: AuthUser, q: MyCommissionsQuery): Promise<Page<MyCommissionRow>> {
    const { rows, total } = await this.queries.commissionPage(user.id, await this.pageOf(user, q));
    return { items: rows.map(toMyCommission), total, page: q.page, pageSize: q.pageSize };
  }

  /** A month is cut in my own tz, as my statements are; without one the tz is not read. */
  private async pageOf(user: AuthUser, { month, ...page }: MyCommissionsQuery) {
    if (!month) return page;
    const { from, to } = monthRangeIn(month, await this.queries.tz(user.id));
    return { ...page, window: { from: from.toISOString(), to: to.toISOString() } };
  }

  async earnings(user: AuthUser, now = new Date()): Promise<MyEarnings> {
    const [terms, share, tz, commissions, adjustments, statements] = await Promise.all([
      this.terms.get(user.id),
      this.terms.renewalShare(),
      this.queries.tz(user.id),
      this.queries.commissions(user.id),
      this.queries.adjustments(user.id),
      this.statements.list({ assistantId: user.id, hideDrafts: true }),
    ]);
    return buildEarnings({
      now: now.toISOString(),
      tz,
      terms: terms ? toTermsView(user.id, terms, share) : null,
      commissions,
      adjustments,
      frozen: frozenLines(statements),
      statements: statements.map(toStatementView),
    });
  }
}
