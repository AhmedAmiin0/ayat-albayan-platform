import type { ChargeQuote } from '@ab/money';
import { Injectable } from '@nestjs/common';
import type {
  Answer,
  RenewalFacts,
  RenewalRow,
} from '@/modules/finance/stripe/renewals/renewals.types';

const NOT_BUILT = 'RenewalSender is not built';

/**
 * Queues the messages of a renewal. Each answers false when the link is no longer open and nothing
 * was queued; a message that already stands under its key counts as queued.
 */
@Injectable()
export class RenewalSender {
  link(_row: RenewalRow, _facts: RenewalFacts, _quote: ChargeQuote): Promise<boolean> {
    throw new Error(NOT_BUILT);
  }

  notice(_row: RenewalRow, _facts: RenewalFacts): Promise<boolean> {
    throw new Error(NOT_BUILT);
  }

  reply(
    _row: RenewalRow,
    _facts: RenewalFacts,
    _to: Extract<Answer, { kind: 'text' }>,
  ): Promise<boolean> {
    throw new Error(NOT_BUILT);
  }
}
