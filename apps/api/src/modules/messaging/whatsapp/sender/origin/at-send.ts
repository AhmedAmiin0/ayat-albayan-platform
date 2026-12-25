import { JOB_DROPPED, sessionWindowOpen } from '@ab/shared';
import { Inject, Injectable, Logger, Optional } from '@nestjs/common';
import { MARKETING_STOPS, type MarketingStops } from '@/common/rules/marketing';
import type { SendOutcome } from '@/modules/messaging/whatsapp/sender/message.job';
import { dropReason } from '@/modules/messaging/whatsapp/sender/send-stale';
import type { DueMessage } from '@/modules/messaging/whatsapp/sender/sender.due';
import { SenderRepo } from '@/modules/messaging/whatsapp/sender/sender.repo';
import { AtSendRepo } from './at-send.repo';
import { BeforeSendRegistry } from './before-send.registry';
import type { BeforeSendVerdict } from './before-send.types';
import { marketingOriginSchema, originKindSchema } from './origin.schemas';
import { waitUntil } from './wait-until';

interface AtSendInput {
  row: DueMessage;
  now: Date;
}

/** Asked again this long after the stop list could not be asked. */
const NO_LIST_WAIT_MS = 5 * 60_000;

const NO_OWNER: BeforeSendVerdict = { kind: 'drop', reason: 'no_owner' };
const OPTED_OUT: BeforeSendVerdict = { kind: 'drop', reason: 'opted_out' };
const WINDOW_CLOSED: BeforeSendVerdict = { kind: 'drop', reason: 'window_closed' };

const isMarketingOrigin = (row: DueMessage): boolean =>
  marketingOriginSchema.safeParse(row.origin_kind).success;

/** A free text or a buttons text: WhatsApp sends it only inside the person's 24-hour window. */
const isSessionText = (row: DueMessage): boolean => row.template_key === null;

/**
 * Right before a row is claimed: expiry and staleness (send-stale, with the marketing stop of a
 * follow-up), then, for a row a job wrote, the window of a text, its owner's verdict and, for a
 * marketing origin, the stop list again. A row without an origin asks nobody. null = send.
 */
@Injectable()
export class AtSend {
  private readonly log = new Logger(AtSend.name);

  constructor(
    private readonly queries: SenderRepo,
    @Optional() private readonly owners?: BeforeSendRegistry,
    @Optional() private readonly repo?: AtSendRepo,
    @Optional() @Inject(MARKETING_STOPS) private readonly stops?: MarketingStops,
  ) {}

  async check({ row, now }: AtSendInput): Promise<SendOutcome | null> {
    const staff = await this.queries.staffAtSend(row);
    const marketing_stopped =
      row.template_key === 'follow_up_slots' && (await this.followUpStopped(row));
    const drop = dropReason({ ...row, marketing_stopped, ...(staff ? { staff } : {}) }, now);
    if (drop) {
      await this.queries.expire(row.id, drop);
      return drop.code;
    }
    return row.origin_kind ? this.originCheck({ row, now }) : null;
  }

  private async originCheck(at: AtSendInput): Promise<SendOutcome | null> {
    const verdict = await this.verdict(at);
    if (verdict.kind === 'wait') {
      await this.repo?.reschedule(at.row.id, waitUntil({ ...at, until: verdict.until }));
      return 'skipped';
    }
    if (verdict.kind === 'send') return null;
    await this.queries.expire(at.row.id, { code: JOB_DROPPED, text: verdict.reason });
    return 'stale';
  }

  /** A closed window ends the row before anybody is asked: it can never go as it is. */
  private async verdict(at: AtSendInput): Promise<BeforeSendVerdict> {
    if (await this.windowClosed(at)) return WINDOW_CLOSED;
    const said = await this.ownerVerdict(at);
    return said.kind === 'send' && isMarketingOrigin(at.row) ? this.marketingVerdict(at) : said;
  }

  private async ownerVerdict({ row, now }: AtSendInput): Promise<BeforeSendVerdict> {
    const kind = originKindSchema.safeParse(row.origin_kind);
    if (!kind.success || !this.owners) return NO_OWNER;
    const asked = { messageId: row.id, originKind: kind.data, originId: row.origin_id ?? null };
    return this.owners.ask(asked, now);
  }

  /** A marketing «send» asks the stop list once more; no list wired means not sent yet. */
  private async marketingVerdict({ row, now }: AtSendInput): Promise<BeforeSendVerdict> {
    if (!this.stops) {
      this.log.warn(`marketing row ${row.id} waits: the stop list is not wired`);
      return { kind: 'wait', until: new Date(now.getTime() + NO_LIST_WAIT_MS) };
    }
    return (await this.open(this.stops, row)) ? OPTED_OUT : { kind: 'send' };
  }

  /** Without a reader the window counts as closed: a text never goes unchecked. */
  private async windowClosed({ row, now }: AtSendInput): Promise<boolean> {
    if (!isSessionText(row)) return false;
    if (!this.repo) return true;
    const last = await this.repo.lastInboundAt(row.phone_e164, row.line ?? 'notifications');
    return !sessionWindowOpen(last, now);
  }

  /** A follow-up keeps its path: no list wired is no stop. */
  private followUpStopped(row: DueMessage): Promise<boolean> {
    return this.stops ? this.open(this.stops, row) : Promise.resolve(false);
  }

  /**
   * An open stop on the phone. An unreadable list throws: the worker leaves the row queued and
   * tries it next pass, so a short outage never drops a row for good.
   */
  private async open(stops: MarketingStops, row: DueMessage): Promise<boolean> {
    return (await stops.open([row.phone_e164])).length > 0;
  }
}
