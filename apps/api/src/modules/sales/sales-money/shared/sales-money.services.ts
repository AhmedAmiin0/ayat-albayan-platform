import { Injectable } from '@nestjs/common';
import { PaymentsService, ReceiptsService } from '@/modules/finance/payments';
import { SubscriptionCreator } from '@/modules/finance/subscriptions';

/**
 * The admin's money services the salesperson's endpoints reuse unchanged (no duplicated money
 * logic).
 */
@Injectable()
export class SalesMoneyServices {
  constructor(
    readonly creator: SubscriptionCreator,
    readonly payments: PaymentsService,
    readonly receipts: ReceiptsService,
  ) {}
}
