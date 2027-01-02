import type { ChargeQuote } from '@ab/money';
import { Injectable } from '@nestjs/common';
import type {
  RenewalFacts,
  RenewalLinkText,
} from '@/modules/finance/stripe/renewals/renewals.types';

/** The words of the renewal messages. */
@Injectable()
export class RenewalTexts {
  link(_facts: RenewalFacts, _quote: ChargeQuote, _url: string): RenewalLinkText {
    throw new Error('RenewalTexts is not built');
  }
}
