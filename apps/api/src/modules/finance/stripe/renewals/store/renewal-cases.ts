import { Injectable } from '@nestjs/common';
import type { RenewalRow } from '@/modules/finance/stripe/renewals/renewals.types';
import { answerOf } from './answers';
import { isLinkPassedOn } from './family-messages';
import { RenewalFactsService } from './renewal-facts';
import { RenewalReadsRepo } from './renewal-reads.repo';
import type { OwnMessages, RenewalCase } from './store.types';

const NOTHING_SENT: OwnMessages = { link: null, notice: null, reply: null };

/** Everything the job asks about its open rows, read in batches. */
@Injectable()
export class RenewalCases {
  constructor(
    private readonly facts: RenewalFactsService,
    private readonly reads: RenewalReadsRepo,
  ) {}

  /** By the id of the finished package; one that cannot be read is left out. */
  async of(rows: readonly RenewalRow[], now: Date): Promise<Map<string, RenewalCase>> {
    if (rows.length === 0) return new Map();
    const ids = rows.map((row) => row.subscription_id);
    const [read, links, sent] = await Promise.all([
      this.facts.withMessages(rows, now),
      this.reads.links(ids),
      this.reads.sent(ids),
    ]);
    const cases = rows.flatMap(({ subscription_id: id, changed_at: since }) => {
      const known = read.get(id);
      if (!known) return [];
      const answer = answerOf(known.messages, { since, now });
      const link = links.get(id) ?? null;
      const isPassedOn = link !== null && isLinkPassedOn(known.messages, link.token);
      const own = { link, sent: sent.get(id) ?? NOTHING_SENT, isPassedOn };
      return [[id, { facts: known.facts, ...own, answer }] as const];
    });
    return new Map(cases);
  }
}
