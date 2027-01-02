import type { ChargeQuote, SubscriptionView } from '@ab/money';
import { Injectable } from '@nestjs/common';

/** What the finished package costs today, in the currency the card is charged in. */
@Injectable()
export class RenewalQuotes {
  /** null when the calculator refuses it (a 4xx); any other error is thrown. */
  of(_finished: SubscriptionView): Promise<ChargeQuote | null> {
    throw new Error('RenewalQuotes is not built');
  }
}
