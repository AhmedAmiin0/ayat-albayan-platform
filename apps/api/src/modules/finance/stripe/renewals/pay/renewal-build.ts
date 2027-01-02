import type { ChargeQuote, SubscriptionView } from '@ab/money';
import { riyadhToday } from '@ab/time';
import { Injectable, Logger } from '@nestjs/common';
import type { LinkRow } from '@/modules/finance/stripe/links/payment-links.repo';
import { renewalInput } from '@/modules/finance/stripe/renewals/plan';
import { isRefusal, RenewalQuotes } from '@/modules/finance/stripe/renewals/send';
import { SubscriptionCreator } from '@/modules/finance/subscriptions';

interface Build {
  link: LinkRow;
  finished: SubscriptionView;
  now: Date;
}

/** The family agreed to the link's terms: a package that now differs from them is not theirs. */
const sameTerms = (link: LinkRow, quote: ChargeQuote): boolean =>
  quote.currency === link.currency &&
  quote.lessons === link.lessons &&
  quote.duration === link.duration;

/** Builds the package a renewal link sells, once: the link's request id is the package's too. */
@Injectable()
export class RenewalBuild {
  private readonly log = new Logger(RenewalBuild.name);

  constructor(
    private readonly creator: SubscriptionCreator,
    private readonly quotes: RenewalQuotes,
  ) {}

  /**
   * null when the platform refuses the package. Of two presses at once the later is refused as a
   * double of the first (RenewalStart), so the package that stands is asked for before that.
   */
  async of(build: Build): Promise<SubscriptionView | null> {
    const made = await this.create(build).catch((e: unknown) => this.refused(e));
    return made ?? this.creator.replay(build.link.client_request_id);
  }

  /** Starts today in Riyadh: a later day would count as no renewal for her commission. */
  private async create({ link, finished, now }: Build): Promise<SubscriptionView | null> {
    const pricing = renewalInput(finished);
    const quote = await this.quotes.of(finished);
    if (!pricing || !quote || !sameTerms(link, quote)) return null;
    const terms = {
      studentId: link.student_id,
      pricing,
      clientRequestId: link.client_request_id,
      startsOn: riyadhToday(now),
    };
    return this.creator.create(terms, link.created_by, { price: link.amount, quote, now });
  }

  private refused(e: unknown): null {
    if (!isRefusal(e)) throw e;
    this.log.warn(`renewal package refused: ${e instanceof Error ? e.message : String(e)}`);
    return null;
  }
}
