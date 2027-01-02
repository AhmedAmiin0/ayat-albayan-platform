import type { RenewalWhy } from '@ab/shared';
import { Injectable } from '@nestjs/common';
import { LinkCancel } from '@/modules/finance/stripe/links/link-cancel';
import type { LinkEnd, RenewalFacts } from '@/modules/finance/stripe/renewals/renewals.types';
import { RenewalNotices } from '@/modules/finance/stripe/renewals/send';
import {
  type OwnMessages,
  type RenewalLink,
  RenewalsRepo,
} from '@/modules/finance/stripe/renewals/store';
import type { CloseStep, Turn } from './run.types';

const isQueued = (sent: OwnMessages): boolean =>
  [sent.link, sent.notice, sent.reply].some((message) => message?.status === 'queued');

/** The link's package is cancelled with it, or was before: the finished one is the newest again. */
const isNewestAgain = ({ own, after }: RenewalFacts): boolean =>
  own?.paid === 0 && after.length === 0;

/** Ends a row, and tells the assistant what a person must know. */
@Injectable()
export class RenewalClosing {
  constructor(
    private readonly rows: RenewalsRepo,
    private readonly links: LinkCancel,
    private readonly notices: RenewalNotices,
  ) {}

  tell({ input }: Turn, why: RenewalWhy): Promise<void> {
    return this.notices.tell(input.row, input.facts, why);
  }

  /** The link first: while it can still be paid, nothing else may change. */
  async close(turn: Turn, step: CloseStep): Promise<void> {
    const end = await this.end(turn.found.link);
    if (end === 'busy') return;
    await this.withdraw(turn);
    const why = end === 'package_stays' ? 'unpaid_package' : step.tell;
    if (why) await this.tell(turn, why);
    const id = turn.input.row.subscription_id;
    if (end === 'ended' && isNewestAgain(turn.input.facts)) await this.rows.reopenTasks(id);
    await this.rows.close(id, step.why);
  }

  /** Our messages that are still in the queue never leave. */
  async withdraw({ input, found }: Turn): Promise<void> {
    if (isQueued(found.sent)) await this.rows.withdraw(input.row.subscription_id);
  }

  /** null: there was nothing to end, because no link was made or it is paid. */
  private async end(link: RenewalLink | null): Promise<LinkEnd | null> {
    if (link === null || link.status === 'paid') return null;
    return this.links.close(link.id, link.created_by);
  }
}
