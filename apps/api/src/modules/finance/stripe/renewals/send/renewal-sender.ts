import type { ChargeQuote } from '@ab/money';
import { effectiveLinkStatus, paymentLinkUrl } from '@ab/shared';
import { Injectable } from '@nestjs/common';
import { z } from 'zod';
import { activeNumberId } from '@/common/configuration/integrations/numbers-overlay';
import { apiPublicOrigin } from '@/common/http/public-origin';
import { wakeOn } from '@/common/jobs';
import { statusOf } from '@/modules/finance/stripe/links/payment-links.mapper';
import type { LinkRow } from '@/modules/finance/stripe/links/payment-links.repo';
import { dayEnd } from '@/modules/finance/stripe/renewals/plan';
import type {
  Answer,
  RenewalFacts,
  RenewalRow,
} from '@/modules/finance/stripe/renewals/renewals.types';
import { RenewalsRepo } from '@/modules/finance/stripe/renewals/store';
import { RENEWAL_KEYS } from '@/modules/messaging/whatsapp';
import { linkEnd, RenewalLinks } from './renewal-links';
import { RenewalMessagesRepo } from './renewal-messages.repo';
import { FINISHED_TEMPLATE, LINK_TEMPLATE, RenewalTexts } from './renewal-texts';
import type { RenewalMessage } from './send.types';

type Move = Parameters<RenewalsRepo['move']>[0];

/** link_over: nobody can pay it any more. other_terms: a link that does not match the message. */
type LinkSending = 'queued' | 'link_over' | 'other_terms';

const REPLY_MS = 60 * 60_000;
/** The states a family is answered in. */
const listeningSchema = z.enum(['link_sent', 'notice_sent']);

const urlOf = (link: LinkRow): string => paymentLinkUrl(apiPublicOrigin(), link.token);

/** Queued now and written by nobody: that is how the sender tells our messages from a person's. */
const queued = (now: Date) =>
  ({
    direction: 'outbound',
    status: 'queued',
    created_by: null,
    scheduled_for: now.toISOString(),
  }) as const;

function toFamily(facts: RenewalFacts, now: Date) {
  const { id, tz, phones } = facts.guardian;
  const [phone_e164] = phones;
  if (phone_e164 === undefined) throw new Error('a renewal message needs a number of the family');
  return { ...queued(now), phone_e164, guardian_id: id, expires_at: dayEnd(tz, now) };
}

/**
 * Queues the messages of a renewal. Without a link that can be paid nothing is queued, and each
 * says so; a message that already stands under its key counts as queued. Every step may be
 * repeated after a stop: the link is read back by its request id and a message has one key.
 */
@Injectable()
export class RenewalSender {
  constructor(
    private readonly links: RenewalLinks,
    private readonly texts: RenewalTexts,
    private readonly messages: RenewalMessagesRepo,
    private readonly rows: RenewalsRepo,
  ) {}

  async link(row: RenewalRow, facts: RenewalFacts, quote: ChargeQuote): Promise<LinkSending> {
    const now = new Date();
    const family = toFamily(facts, now);
    const link = await this.links.of(facts, quote);
    if (!link) return 'other_terms';
    const move = {
      id: row.subscription_id,
      from: 'waiting',
      to: 'link_sent',
      linkId: link.id,
    } as const;
    const { expires_at } = link;
    if (effectiveLinkStatus({ status: statusOf(link), expires_at }, now) !== 'open') {
      // The row keeps the ended link, or the next run would start from nothing for ever.
      await this.rows.move(move);
      return 'link_over';
    }
    const { params } = await this.texts.link(facts, quote, urlOf(link));
    const template = { template_key: LINK_TEMPLATE, template_params: params };
    const dedup_key = `${RENEWAL_KEYS.link}${row.subscription_id}`;
    await this.send({ ...family, ...template, dedup_key }, move);
    return 'queued';
  }

  async notice(row: RenewalRow, facts: RenewalFacts): Promise<boolean> {
    if (!(await this.links.standing(row))) return false;
    const template = {
      template_key: FINISHED_TEMPLATE,
      template_params: this.texts.finished(facts),
    };
    const dedup_key = `${RENEWAL_KEYS.finished}${row.subscription_id}`;
    const message = { ...toFamily(facts, new Date()), ...template, dedup_key };
    return this.send(message, { id: row.subscription_id, from: 'link_sent', to: 'notice_sent' });
  }

  async reply(
    row: RenewalRow,
    facts: RenewalFacts,
    to: Extract<Answer, { kind: 'text' }>,
  ): Promise<boolean> {
    const now = new Date();
    if (!row.link_id || !(await this.rows.renewLink(row.link_id, linkEnd(now)))) return false;
    const link = await this.links.standing(row);
    if (!link) return false;
    const message = {
      ...queued(now),
      phone_e164: to.phone,
      guardian_id: facts.guardian.id,
      body: this.texts.reply(link, urlOf(link)),
      line: to.line,
      number_id: activeNumberId(to.line) ?? null,
      dedup_key: `${RENEWAL_KEYS.reply}${row.subscription_id}`,
      expires_at: new Date(now.getTime() + REPLY_MS).toISOString(),
    };
    const from = listeningSchema.parse(row.state);
    return this.send(message, { id: row.subscription_id, from, to: 'reply_sent' });
  }

  /** The row moves before the sender is woken, so a fast answer finds it in its new state. */
  private async send(message: RenewalMessage, move: Move): Promise<true> {
    const made = await this.messages.queue(message);
    await this.rows.move(move);
    wakeOn(made);
    return true;
  }
}
