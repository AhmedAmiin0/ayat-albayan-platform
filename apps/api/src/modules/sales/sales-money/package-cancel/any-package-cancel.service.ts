import type { SalesPackageCancelCheck, SalesPackageCancelled } from '@ab/shared';
import type { SubscriptionCancel as CancelBody, SubscriptionView } from '@ab/money';
import { Injectable } from '@nestjs/common';
import type { AuthUser } from '@/common/auth/verify-token';
import { SubscriptionCancel } from '@/modules/finance/subscriptions';
import { SalesMoneyScope } from '@/modules/sales/sales-money/shared';
import { isSales } from '@/common/auth/roles';

/** Any student's package unless the assignment rule is enforced; answers id and status only. */
@Injectable()
export class AnyPackageCancel {
  constructor(
    private readonly cancels: SubscriptionCancel,
    private readonly scope: SalesMoneyScope,
  ) {}

  /** 404 subscription_not_found; else what the POST would refuse (null: it may). */
  async check(id: string, user: AuthUser): Promise<SalesPackageCancelCheck> {
    const before = await this.allowed(id, user);
    const { block, booked, shared } = await this.cancels.check(before);
    return { subscriptionId: before.id, block, lessons: booked, shared };
  }

  async cancel(id: string, input: CancelBody, user: AuthUser): Promise<SalesPackageCancelled> {
    const before = await this.allowed(id, user);
    const done = await this.cancels.cancel(before, { ...input, actorId: user.id });
    return { id: done.subscription.id, status: 'cancelled', cancelledLessons: done.cancelledLessons };
  }

  /** The package (404), then the ownership rule for an assistant (403) before anything is read. */
  private async allowed(id: string, user: AuthUser): Promise<SubscriptionView> {
    const before = await this.cancels.view(id);
    if (isSales(user)) await this.scope.assertOwns(user, before.student.id);
    return before;
  }
}
