import { Inject, Injectable, Optional } from '@nestjs/common';
import { MARKETING_STOPS, type MarketingStops } from '@/common/rules/marketing';
import type { SendOutcome } from '@/modules/messaging/whatsapp/sender/message.job';
import { dropReason } from '@/modules/messaging/whatsapp/sender/send-stale';
import type { DueMessage } from '@/modules/messaging/whatsapp/sender/sender.due';
import { SenderRepo } from '@/modules/messaging/whatsapp/sender/sender.repo';
import { AtSendRepo } from './at-send.repo';
import { BeforeSendRegistry } from './before-send.registry';
import type { BeforeSendVerdict } from './before-send.types';
import { marketingOriginSchema, originKindSchema } from './origin.schemas';

interface AtSendInput {
  row: DueMessage;
  now: Date;
}

const NO_OWNER: BeforeSendVerdict = { kind: 'drop', reason: 'no_owner' };
const OPTED_OUT: BeforeSendVerdict = { kind: 'drop', reason: 'opted_out' };

const isMarketingOrigin = (row: DueMessage): boolean =>
  marketingOriginSchema.safeParse(row.origin_kind).success;

/**
 * Right before a row is claimed: expiry and staleness (send-stale, with the marketing stop of a
 * follow-up), then, for a row a job wrote, its owner's verdict and, for a marketing origin, the
 * stop list again. A row without an origin asks nobody. null = send.
 */
@Injectable()
export class AtSend {
  constructor(
    private readonly queries: SenderRepo,
    @Optional() private readonly owners?: BeforeSendRegistry,
    @Optional() private readonly repo?: AtSendRepo,
    @Optional() @Inject(MARKETING_STOPS) private readonly stops?: MarketingStops,
  ) {}

  async check({ row, now }: AtSendInput): Promise<SendOutcome | null> {
    const staff = await this.queries.staffAtSend(row);
    const marketing_stopped = row.template_key === 'follow_up_slots' && (await this.stopped(row));
    const drop = dropReason({ ...row, marketing_stopped, ...(staff ? { staff } : {}) }, now);
    if (drop) {
      await this.queries.expire(row.id, drop);
      return drop.code;
    }
    return row.origin_kind ? this.originCheck({ row, now }) : null;
  }

  private async originCheck({ row, now }: AtSendInput): Promise<SendOutcome | null> {
    const verdict = await this.verdict({ row, now });
    if (verdict.kind === 'wait') {
      await this.repo?.reschedule(row.id, verdict.until);
      return 'skipped';
    }
    if (verdict.kind === 'send') return null;
    await this.queries.expire(row.id, { code: 'stale', text: `dropped: ${verdict.reason}` });
    return 'stale';
  }

  private async verdict({ row, now }: AtSendInput): Promise<BeforeSendVerdict> {
    const kind = originKindSchema.safeParse(row.origin_kind);
    if (!kind.success || !this.owners) return NO_OWNER;
    const asked = { messageId: row.id, originKind: kind.data, originId: row.origin_id ?? null };
    const said = await this.owners.ask(asked, now);
    return (await this.optedOut(row, said)) ? OPTED_OUT : said;
  }

  /** A marketing origin's «send» is asked against the stop list once more. */
  private async optedOut(row: DueMessage, said: BeforeSendVerdict): Promise<boolean> {
    if (said.kind !== 'send' || !isMarketingOrigin(row)) return false;
    return this.stopped(row);
  }

  /**
   * An open stop on the phone. An unreadable list throws: the worker leaves the row queued and
   * tries it next pass, so a short outage never drops a follow-up for good.
   */
  private async stopped(row: DueMessage): Promise<boolean> {
    if (!this.stops) return false;
    return (await this.stops.open([row.phone_e164])).length > 0;
  }
}
