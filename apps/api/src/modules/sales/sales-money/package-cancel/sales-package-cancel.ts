import type { SalesMoneyCancelled } from '@ab/shared';
import type { SubscriptionCancel as CancelBody } from '@ab/money';
import { Injectable } from '@nestjs/common';
import type { AuthUser } from '@/common/auth/verify-token';
import { SubscriptionCancel } from '@/modules/finance/subscriptions';
import { SalesMoneyScope, toSalesSubscription } from '@/modules/sales/sales-money/shared';

/** Own student only while enforced; 404 then 403 before any write; the admin's rules apply. */
@Injectable()
export class SalesPackageCancel {
  constructor(
    private readonly scope: SalesMoneyScope,
    private readonly cancels: SubscriptionCancel,
  ) {}

  async cancel(id: string, input: CancelBody, user: AuthUser): Promise<SalesMoneyCancelled> {
    const before = await this.cancels.view(id);
    await this.scope.assertOwns(user, before.student.id);
    const done = await this.cancels.cancel(before, { ...input, actorId: user.id });
    return { ...toSalesSubscription(done.subscription), cancelledLessons: done.cancelledLessons };
  }
}
