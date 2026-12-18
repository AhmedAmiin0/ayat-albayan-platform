import { riyadhToday } from '@ab/time';
import { Injectable } from '@nestjs/common';
import { badRequest, conflict } from '@/common/http/errors';
import { BalanceRepo } from '@/modules/finance/subscriptions/money/balance.repo';
import { MoneyWrites } from '@/modules/finance/subscriptions/money/money-writes';
import {
  SubscriptionsRepo,
  type SubRow,
} from '@/modules/finance/subscriptions/shared/subscriptions.repo';
import { StartDateEditRepo } from './start-date-edit.repo';

interface StartsBack {
  startsBack?: string;
}

interface StartBackMove {
  id: string;
  /** The first lesson's local day, YYYY-MM-DD. */
  to: string;
  actorId: string;
}

/**
 * The start stays once a lesson of the package counted (lessons_used includes the ones used before
 * the platform), and never moves before the Riyadh day the package was recorded: an earlier start
 * would take the assistant's commission away (subscription_already_started, migration 942).
 */
const isFixed = (row: SubRow, used: number, to: string): boolean =>
  used > 0 || to < riyadhToday(new Date(row.created_at));

/**
 * A first lesson before the package's start moves that start back instead of being refused
 * (docs/75 call 1), while none of its lessons counted; the balance FIFO follows starts_on, so the
 * write recomputes it (MoneyWrites) and is audited as a start-date edit.
 */
@Injectable()
export class StartBack {
  constructor(
    private readonly rows: SubscriptionsRepo,
    private readonly balance: BalanceRepo,
    private readonly repo: StartDateEditRepo,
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
   * A first lesson on `startsOn`: {} on or after the package's start; before it, the day the start
   * moves back to while it may, else 400 starts_before_subscription.
   */
  async back(sub: { id: string; starts_on: string }, startsOn: string): Promise<StartsBack> {
    if (startsOn >= sub.starts_on) return {};
    if (await this.fixed(sub.id, startsOn)) throw badRequest('starts_before_subscription');
    return { startsBack: startsOn };
  }

  /**
   * starts_on → `to` when later (a retry finds it moved and writes nothing), compare-and-set on the
   * day read; 400 starts_before_subscription once fixed, 409 start_date_changed on a race.
   */
  async move(input: StartBackMove): Promise<void> {
    const before = await this.rows.get(input.id);
    if (before === null || before.starts_on <= input.to) return;
    if (await this.fixed(input.id, input.to)) throw badRequest('starts_before_subscription');
    const write = { id: before.id, from: before.starts_on, to: input.to };
    const after = await this.repo.setStartsOn(write);
    if (!after) throw conflict('start_date_changed');
    const audit = { entity: 'subscriptions', entityId: after.id, action: 'update' };
    await this.writes.done({ actorId: input.actorId, ...audit, before, after }, before.student_id);
  }
}
