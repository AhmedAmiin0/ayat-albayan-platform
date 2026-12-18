import { riyadhToday } from '@ab/time';
import { Injectable } from '@nestjs/common';
import { badRequest } from '@/common/http/errors';
import { BalanceRepo } from '@/modules/finance/subscriptions/money/balance.repo';
import { MoneyWrites } from '@/modules/finance/subscriptions/money/money-writes';
import {
  SubscriptionsRepo,
  type SubRow,
} from '@/modules/finance/subscriptions/shared/subscriptions.repo';
import type {
  StartBackDone,
  StartsBack,
  StartsBackInput,
  StartsBackRow,
} from './start-back.types';

/**
 * The start stays once a lesson of the package counted (lessons_used includes the ones used before
 * the platform), and never moves before the Riyadh day the package was recorded: an earlier start
 * would take the assistant's commission away (subscription_already_started, migration 942).
 */
const isFixed = (row: SubRow, used: number, to: string): boolean =>
  used > 0 || to < riyadhToday(new Date(row.created_at));

/** The starts_back key of the booking RPCs: they move the start in their own transaction. */
export const startsBackRow = (input: StartsBackInput): StartsBackRow => ({
  subscription_id: input.subscriptionId,
  from: input.back.from,
  to: input.back.to,
  tz: input.tz,
});

/**
 * A first lesson before the package's start moves that start back instead of being refused
 * (docs/75 call 1), while none of its lessons counted. The API checks it here; create_booking and
 * change_course move it inside their transaction (migration 20261219000700) and write its audit
 * row; after the commit the balance FIFO, which follows starts_on, is recomputed (recorded).
 */
@Injectable()
export class StartBack {
  constructor(
    private readonly rows: SubscriptionsRepo,
    private readonly balance: BalanceRepo,
    private readonly writes: MoneyWrites,
  ) {}

  /** Can a first lesson on `to` not move the package's start back? A missing package: fixed. */
  async fixed(id: string, to: string): Promise<boolean> {
    const [row, balance] = await Promise.all([
      this.rows.get(id),
      this.balance.forSubscriptions([id]),
    ]);
    return row === null || isFixed(row, balance.get(id)?.lessons_used ?? 0, to);
  }

  /**
   * A first lesson on `firstDay`: {} on or after the package's start; before it, the move from the
   * start to that day while it may, else 400 starts_before_subscription.
   */
  async back(
    sub: { id: string; starts_on: string },
    firstDay: string,
  ): Promise<{ startsBack?: StartsBack }> {
    if (firstDay >= sub.starts_on) return {};
    if (await this.fixed(sub.id, firstDay)) throw badRequest('starts_before_subscription');
    return { startsBack: { from: sub.starts_on, to: firstDay } };
  }

  /** After the commit: statuses and alerts follow the moved start (the RPC audited it). */
  async recorded(done: StartBackDone): Promise<void> {
    const entry = { entity: 'subscriptions', entityId: done.subscriptionId, action: 'update' };
    await this.writes.recorded({ actorId: done.actorId, ...entry }, done.studentId);
  }
}
