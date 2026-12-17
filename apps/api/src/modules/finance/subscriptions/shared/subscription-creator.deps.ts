import { Injectable } from '@nestjs/common';
import { PriceTables } from '@/modules/finance/price-lists';
import { RenewalStart } from '@/modules/finance/subscriptions/renewal-start';

/** SubscriptionCreator's start-day and price-version collaborators, one injectable (max-params). */
@Injectable()
export class CreatorDeps {
  constructor(
    readonly starts: RenewalStart,
    readonly tables: PriceTables,
  ) {}
}
