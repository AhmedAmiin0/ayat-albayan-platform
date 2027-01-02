import { errorMessage } from '@ab/core';
import type { RenewalVerdict } from '@ab/shared';
import { Injectable, Logger } from '@nestjs/common';
import { arrivalOf, verdictOf } from '@/modules/finance/stripe/renewals/plan';
import type {
  RenewalFacts,
  RenewalMode,
  RenewalRow,
  StepInput,
} from '@/modules/finance/stripe/renewals/renewals.types';
import { RenewalTemplates } from '@/modules/finance/stripe/renewals/send';
import {
  type OwnMessages,
  type RenewalCase,
  RenewalCases,
  type RenewalLink,
  RenewalsRepo,
} from '@/modules/finance/stripe/renewals/store';
import { SENDING } from '@/modules/messaging/whatsapp';
import { RenewalSteps } from './renewal-steps';

/** What holds for every row of one run. */
interface Conditions {
  mode: RenewalMode;
  isReady: boolean;
  now: Date;
}

/** An open link that no package was attached to. */
const freeLink = ({ link }: RenewalCase): RenewalLink | null =>
  link?.status === 'open' && link.subscription_id === null ? link : null;

const standingOwn = ({ own }: RenewalFacts): RenewalFacts['own'] =>
  own?.status === 'cancelled' ? null : own;

const verdictIn = (found: RenewalCase, isReady: boolean): RenewalVerdict => {
  const verdict = verdictOf(found.facts);
  return verdict === 'send' && !isReady ? 'not_ready' : verdict;
};

/** In the queue and not at Meta yet, so withdrawing it still stops it. */
const isCallable = (message: OwnMessages['link']): boolean =>
  message?.status === 'queued' && message.error_code !== SENDING;

const inputOf = (row: RenewalRow, found: RenewalCase, at: Conditions): StepInput => ({
  row,
  facts: found.facts,
  verdict: verdictIn(found, at.isReady),
  link: found.link,
  sent: {
    link: found.isPassedOn ? 'arrived' : arrivalOf(found.sent.link, at.now),
    notice: arrivalOf(found.sent.notice, at.now),
    reply: arrivalOf(found.sent.reply, at.now),
  },
  isLinkQueued: isCallable(found.sent.link),
  answer: found.answer,
  mode: at.mode,
  now: at.now,
});

/** Takes every open row one step further; what goes wrong with one leaves the others alone. */
@Injectable()
export class RenewalRun {
  private readonly log = new Logger(RenewalRun.name);

  constructor(
    private readonly rows: RenewalsRepo,
    private readonly cases: RenewalCases,
    private readonly templates: RenewalTemplates,
    private readonly steps: RenewalSteps,
  ) {}

  async all(mode: RenewalMode, now: Date): Promise<void> {
    const rows = await this.rows.open();
    const cases = await this.cases.of(rows, now);
    const at = { mode, now, isReady: await this.isReady(rows, mode) };
    for (const row of rows) {
      const found = cases.get(row.subscription_id);
      if (found) await this.guarded(row, found, at);
    }
  }

  /** Asked only when a first message could leave; what cannot be read is not ready. */
  private async isReady(rows: readonly RenewalRow[], mode: RenewalMode): Promise<boolean> {
    if (mode !== 'on' || !rows.some((row) => row.state === 'waiting')) return false;
    try {
      return (await this.templates.ready()).length === 0;
    } catch (e) {
      this.log.warn(`renewal templates unread, first messages wait: ${errorMessage(e)}`);
      return false;
    }
  }

  private async guarded(row: RenewalRow, found: RenewalCase, at: Conditions): Promise<void> {
    try {
      await this.one(row, found, at);
    } catch (e) {
      const id = row.subscription_id;
      this.log.warn(`package renewal ${id} left for the next run: ${errorMessage(e)}`);
    }
  }

  private async one(row: RenewalRow, found: RenewalCase, at: Conditions): Promise<void> {
    const link = freeLink(found);
    const own = standingOwn(found.facts);
    // «Pay now» made the package and has not attached it yet: the rest is for the next run.
    if (link && own) await this.rows.attach(link.id, own.id);
    else await this.steps.take({ input: inputOf(row, found, at), found });
  }
}
