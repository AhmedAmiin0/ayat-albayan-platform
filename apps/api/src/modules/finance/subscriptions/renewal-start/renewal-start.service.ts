import { renewalRefusalSchema, renewalStart } from '@ab/money';
import { riyadhToday } from '@ab/time';
import { HttpStatus, Injectable } from '@nestjs/common';
import { z } from 'zod';
import { httpError } from '@/common/http/errors';
import { BalanceRepo } from '@/modules/finance/subscriptions/money/balance.repo';
import { SubscriptionsRepo } from '@/modules/finance/subscriptions/shared/subscriptions.repo';
import { toStartPackages } from './renewal-start.mapper';
import type { NewPackage } from './renewal-start.types';

const STATUS = z.record(renewalRefusalSchema, z.number()).readonly().decode({
  duplicate_open_package: HttpStatus.CONFLICT,
  renewal_overlaps_current: HttpStatus.BAD_REQUEST,
  used_before_on_renewal: HttpStatus.BAD_REQUEST,
});

/**
 * The day a new package starts on, decided here for every create path (admin, sales, payment
 * link): after the student's current package, never over it, never a second identical open one.
 */
@Injectable()
export class RenewalStart {
  constructor(
    private readonly subs: SubscriptionsRepo,
    private readonly balances: BalanceRepo,
  ) {}

  async startsOn(row: NewPackage, now = new Date()): Promise<string> {
    const rows = await this.subs.forStudent(row.student_id);
    const ids = rows.map((r) => r.id);
    const [balances, courseEnds] = await Promise.all([
      this.balances.forSubscriptions(ids),
      this.balances.courseEnds(ids),
    ]);
    const result = renewalStart({
      packages: toStartPackages(rows, { balances, courseEnds }),
      terms: {
        package: row.package ?? null,
        duration: row.duration,
        lessons_total: row.lessons_total,
      },
      startsOn: row.starts_on,
      today: riyadhToday(now),
      lessonsUsedBefore: row.lessons_used_before ?? 0,
    });
    if (result.ok) return result.startsOn;
    throw httpError(STATUS[result.code], result.code, result.details);
  }
}
