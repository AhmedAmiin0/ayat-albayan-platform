import type { ChargeQuote, SubscriptionView } from '@ab/money';
import { HttpException, Injectable } from '@nestjs/common';
import { LinkCharge } from '@/modules/finance/stripe/links/link-charge';
import { renewalInput } from '@/modules/finance/stripe/renewals/plan';

/** The platform's own no (a 4xx): asking again brings the same answer. */
export const isRefusal = (e: unknown): boolean => e instanceof HttpException && e.getStatus() < 500;

/** What the finished package costs today, in the currency the card is charged in. */
@Injectable()
export class RenewalQuotes {
  constructor(private readonly charge: LinkCharge) {}

  /** null when it is no longer sold or the calculator refuses it; any other error is thrown. */
  async of(finished: SubscriptionView): Promise<ChargeQuote | null> {
    const pricing = renewalInput(finished);
    if (!pricing) return null;
    try {
      return await this.charge.quote({ studentId: finished.student.id, pricing });
    } catch (e) {
      if (isRefusal(e)) return null;
      throw e;
    }
  }
}
